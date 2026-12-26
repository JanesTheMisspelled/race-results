import Chip from "@mui/material/Chip";
import type { SxProps, Theme } from "@mui/material/styles";
import { contrastText } from "../api";

interface RaceTypeChipProps {
  name?: string;
  backgroundColor?: string | null;
  foregroundColor?: string | null;
  size?: "small" | "medium";
  sx?: SxProps<Theme>;
}

// The badge for a race type, filled with the type's colors when set. A background
// without a foreground gets black or white text, whichever reads better on it.
export default function RaceTypeChip({ name, backgroundColor, foregroundColor, size = "small", sx }: RaceTypeChipProps) {
  return (
    <Chip
      label={name}
      size={size}
      sx={[
        {
          bgcolor: backgroundColor ?? undefined,
          color: foregroundColor ?? (backgroundColor ? contrastText(backgroundColor) : undefined),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}
