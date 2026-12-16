import IconButton from "@mui/material/IconButton";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import { Typography } from "@mui/material";
import WrapperAppBar from "./WrapperAppBar";
import { useContext } from "react";
import i18nContext from "../../contexts/i18nContext";
import { doI18n } from "pankosmia-lib/i18n";
export default function BasiqueAppBar({ titleKey }) {
  const { i18nRef } = useContext(i18nContext);

  return (
    <WrapperAppBar>
      <IconButton
        size="medium"
        edge="start"
        color="inherit"
        onClick={() => (window.location.href = "/clients/ensemble-workspace/")}
      >
        <ArrowBackOutlinedIcon
          sx={{
            transform: (theme) =>
              theme.direction === "rtl" ? "scaleX(-1)" : "none",
          }}
        />
      </IconButton>
      <Typography variant="h6">{doI18n(titleKey, i18nRef.current)}</Typography>
    </WrapperAppBar>
  );
}
