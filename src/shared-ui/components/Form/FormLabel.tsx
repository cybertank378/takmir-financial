//Files: src/shared-ui/component/Form/FormLabel.tsx
// src/shared-ui/component/Form/FormLabel.tsx

import clsx from "clsx";

interface Props {
  children: React.ReactNode;
  htmlFor?: string;
  className?: string; // ✅ tambahkan ini
}

export default function FormLabel({ children, htmlFor, className }: Props) {
  return (
    <label
      htmlFor={htmlFor}
      className={clsx(
        "text-sm font-medium text-gray-900",
        className, // ✅ gabungkan
      )}
    >
      {children}
    </label>
  );
}
