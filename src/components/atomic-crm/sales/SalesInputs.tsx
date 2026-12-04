import { DesignSlots } from "@/ddc/pages/pageDesign";
import { email, useGetIdentity, useRecordContext } from "ra-core";
import { BooleanInput } from "@/components/admin/boolean-input";
import { TextInput } from "@/components/admin/text-input";
import { ReferenceInput } from "@/components/admin/reference-input";
import { SelectInput } from "@/components/admin/select-input";
import { useLocalizedName } from "@/ddc/ui/labels";

import type { Sale } from "../types";

export const DDC_DEPARTMENT_CHOICES = [
  { id: "ฝ่ายขาย", name: "ฝ่ายขาย (Sales)" },
  { id: "ฝ่ายการตลาด", name: "ฝ่ายการตลาด (Marketing)" },
  { id: "ฝ่ายวิศวกรรม / R&D", name: "ฝ่ายวิศวกรรม / R&D (Engineering)" },
  { id: "ฝ่ายประกันคุณภาพ", name: "ฝ่ายประกันคุณภาพ (QA/QC)" },
  { id: "ฝ่ายผลิต", name: "ฝ่ายผลิต (Production)" },
  {
    id: "ฝ่ายจัดซื้อ / ซัพพลายเชน",
    name: "ฝ่ายจัดซื้อ / ซัพพลายเชน (Procurement)",
  },
  { id: "ฝ่ายบัญชีและการเงิน", name: "ฝ่ายบัญชีและการเงิน (Finance)" },
  { id: "ฝ่ายบริการหลังการขาย", name: "ฝ่ายบริการหลังการขาย (Service)" },
  { id: "ฝ่ายไอที / ระบบสารสนเทศ", name: "ฝ่ายไอที / ระบบสารสนเทศ (IT)" },
  { id: "ฝ่ายบริหาร", name: "ฝ่ายบริหาร (Management)" },
  { id: "อื่นๆ", name: "อื่นๆ (Other)" },
];

export function SalesInputs() {
  const { identity } = useGetIdentity();
  const record = useRecordContext<Sale>();
  const localizedName = useLocalizedName();
  return (
    <div className="space-y-4 w-full">
      <DesignSlots page="sales" panel="form">
        {record && "username" in record && (
          <TextInput
            source="username"
            label="รหัสพนักงาน / ชื่อผู้ใช้"
            readOnly
            helperText={false}
          />
        )}
        <TextInput
          source="first_name"
          placeholder="เช่น สมชาย"
          helperText={false}
        />
        <TextInput
          source="last_name"
          placeholder="เช่น ใจดี"
          helperText={false}
        />
        <TextInput source="email" validate={[email()]} helperText={false} />
        <TextInput source="phone" label="เบอร์โทรศัพท์" helperText={false} />
        <SelectInput
          source="department"
          label="แผนก"
          choices={DDC_DEPARTMENT_CHOICES}
          helperText={false}
        />
        <TextInput source="position" label="ตำแหน่ง" helperText={false} />
        <ReferenceInput
          source="role_key"
          reference="ddc_roles"
          sort={{ field: "sort_order", order: "ASC" }}
        >
          <SelectInput
            optionText={(role: { name?: string; name_en?: string }) =>
              localizedName(role)
            }
            helperText={false}
            readOnly={record?.id === identity?.id}
          />
        </ReferenceInput>
        <BooleanInput
          source="administrator"
          readOnly={record?.id === identity?.id}
          helperText={false}
        />
        <BooleanInput
          source="disabled"
          readOnly={record?.id === identity?.id}
          helperText={false}
        />
      </DesignSlots>
    </div>
  );
}
