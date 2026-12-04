import { Typography } from "@mui/material";
import { doI18n } from "pankosmia-lib/i18n";
import I18nContext from "../../contexts/i18nContext";
import { useContext } from "react";
import PanDialogActionsArray from "./PanDialogActionsArray";
import PanBasicDialog from "./PanBasicDialog";

export default function PanDialogInternetRequired({
  internetRequired,
  setInternetRequired,
  ActionButton,
  nameProduct,
}) {
  const { i18nRef } = useContext(I18nContext);
  return (
    <PanBasicDialog
      titleLabel={doI18n(
        "library:pankosmia-rcl:internet_required_title",
        i18nRef.current,
      )}
      isOpen={internetRequired}
      closeFn={() => setInternetRequired(false)}
      actionsButtonArray={PanDialogActionsArray({
        actionLabel: doI18n("library:pankosmia-rcl:accept", i18nRef.current),
        closeFn: () => setInternetRequired(false),
        closeLabel: doI18n("library:pankosmia-rcl:cancel", i18nRef.current),
        actionFn: ActionButton,
      })}
    >
      <Typography variant="body1">
        {doI18n(
          "library:pankosmia-rcl:internet_required_message",
          i18nRef.current,
        ).replace("{app_name}", nameProduct)}
      </Typography>
    </PanBasicDialog>
  );
}
