import { SKILL_STATUSES, STATUS_LABELS, type SkillStatus } from "@/lib/profile";

interface Props {
  id: string;
  value: SkillStatus;
  onChange: (status: SkillStatus) => void;
  hasEvidence: boolean;
}

/** Status picker; "Demonstrated" is only selectable once evidence exists. */
export function StatusSelect({ id, value, onChange, hasEvidence }: Props) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value as SkillStatus)}
    >
      {SKILL_STATUSES.map((s) => (
        <option
          key={s}
          value={s}
          disabled={s === "demonstrated" && !hasEvidence}
        >
          {STATUS_LABELS[s]}
          {s === "demonstrated" && !hasEvidence ? " (needs evidence)" : ""}
        </option>
      ))}
    </select>
  );
}
