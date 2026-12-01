import { Box, Typography } from "@mui/material";
import { useContext } from "react";
import { doI18n } from "pankosmia-lib/i18n";
import I18nContext from "../../../contexts/i18nContext";
import PanCopyright from "./PanCopyright";
// ⚠️ adjust this path to where buildCopyrightString lives in your lib
import { buildCopyrightString } from "./PanCopyrightUtils";
export default function PanCopyrightWrapper({
  readOnly = true,
  optionCopyright,
  setOptionCopyright,
  setCopyright,
  copyright,
}) {
  const { i18nRef } = useContext(I18nContext);

  const rows = [
    {
      label: "library:pankosmia-rcl:copyright",
      value: copyright
        ? (buildCopyrightString(optionCopyright, copyright) ?? "")
        : "",
    },
  ];

  return readOnly ? (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {rows.map(({ label, value }) => (
        <Box key={label}>
          <Typography
            variant="caption"
            sx={{ display: "block", color: "text.secondary" }}
          >
            {doI18n(label, i18nRef.current)}
          </Typography>
          <Typography variant="body1" sx={{ whiteSpace: "pre-wrap" }}>
            {value}
          </Typography>
        </Box>
      ))}
    </Box>
  ) : (
    <PanCopyright
      optionCopyright={optionCopyright}
      setOptionCopyright={setOptionCopyright}
      setCopyright={setCopyright}
      copyright={copyright}
    />
  );
}
