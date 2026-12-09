import { Select } from 'tdesign-react';
import type { Role } from '../api/types';
import { ROLE_LABEL, ROLE_ORDER } from '../lib/roles';

interface RoleSwitcherProps {
  role: Role;
  onChange: (role: Role) => void;
}

export function RoleSwitcher({ role, onChange }: RoleSwitcherProps) {
  return (
    <div className="role-switcher">
      <span className="role-switcher__label">当前视角</span>
      <Select
        className="role-switcher__select"
        size="small"
        value={role}
        options={ROLE_ORDER.map((item) => ({ label: ROLE_LABEL[item], value: item }))}
        onChange={(value) => onChange(value as Role)}
      />
    </div>
  );
}
