import { ErpBridge } from "./ErpBridge";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useDdcLocale } from "../ui/labels";
import { ErpLiveDashboard } from "./ErpLiveDashboard";
import { erpRequest, ErpRequestError } from "./erpReadClient";

const labels = {
  th: {
    title: "ข้อมูลจาก Dynamics 365 ERP",
    loading: "กำลังตรวจสอบการเชื่อมต่อของ CRM…",
    setup: "กรุณาให้ผู้ดูแลระบบตรวจสอบการตั้งค่าบัญชีแอป ERP ของ CRM",
    session: "เซสชัน CRM หมดอายุ กรุณาเข้าสู่ระบบ CRM อีกครั้ง",
    denied: "บัญชี CRM ของคุณไม่มีสิทธิ์ดูหน้า ERP กรุณาติดต่อผู้ดูแล CRM",
    failure: "ตรวจสอบการเชื่อมต่อ ERP ไม่สำเร็จ",
    retry: "ตรวจสอบอีกครั้ง",
    login: "เข้าสู่ระบบ CRM",
  },
  en: {
    title: "Dynamics 365 ERP",
    loading: "Checking the CRM service connection…",
    setup:
      "ERP application setup is incomplete. Ask your CRM administrator to check the service configuration.",
    session: "Your CRM session has expired. Sign in to CRM again.",
    denied:
      "Your CRM role cannot view ERP data. Contact your CRM administrator.",
    failure: "ERP service status unavailable.",
    retry: "Check again",
    login: "Sign in to CRM",
  },
} as const;

type Status = "loading" | "ready" | "setup" | "session" | "denied" | "failure";

export function ErpReadPage() {
  const text = labels[useDdcLocale()];
  const [status, setStatus] = useState<Status>("loading");
  const [detail, setDetail] = useState("");
  const active = useRef<AbortController | null>(null);
  const check = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setStatus("loading");
    setDetail("");
    try {
      const result = await erpRequest<{ configured: boolean; mode: string }>(
        "status",
        { signal: controller.signal },
      );
      if (!controller.signal.aborted)
        setStatus(
          result.configured && result.mode === "application"
            ? "ready"
            : "setup",
        );
    } catch (failure) {
      if (controller.signal.aborted) return;
      const statusCode =
        failure instanceof ErpRequestError ? failure.status : undefined;
      setStatus(
        statusCode === 401
          ? "session"
          : statusCode === 403
            ? "denied"
            : failure instanceof ErpRequestError && failure.serviceSetupFailed
              ? "setup"
              : "failure",
      );
      setDetail(failure instanceof Error ? failure.message : "");
    }
  }, []);

  useEffect(() => {
    void check();
    return () => active.current?.abort();
  }, [check]);

  const sessionExpired = useCallback((message: string) => {
    setStatus("session");
    setDetail(message);
  }, []);

  return (
    <div className="flex flex-col gap-4 py-4">
      <h1 className="text-2xl font-semibold">{text.title}</h1>
      {status === "ready" ? (
        <>
          <ErpBridge />
          <ErpLiveDashboard onUnauthorized={sessionExpired} />
        </>
      ) : (
        <div className="space-y-3 rounded-lg border p-4 text-sm">
          <p role={status === "loading" ? "status" : "alert"}>
            {text[status]} {detail}
          </p>
          {status === "session" ? (
            <Button size="sm" onClick={() => window.location.reload()}>
              {text.login}
            </Button>
          ) : (
            status !== "loading" && (
              <Button size="sm" variant="outline" onClick={() => void check()}>
                {text.retry}
              </Button>
            )
          )}
        </div>
      )}
    </div>
  );
}
