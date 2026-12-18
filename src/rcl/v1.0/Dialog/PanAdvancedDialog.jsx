import React, { useContext } from "react";
import {
  Box,
  Dialog,
  Typography,
  useTheme,
  useMediaQuery,
  DialogContent,
  DialogTitle,
  DialogActions,
  IconButton,
  Divider,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";
import { doI18n } from "pankosmia-lib/i18n";
import I18nContext from "../../contexts/i18nContext";

export default function PanAdvancedDialog({
  titleLabel,
  isOpen,
  closeFn,
  children,
  actionsButtonArray,
  requiredFieldsLabel = false,
  header = null, // fixed content between the title and the scrolling content
  fullHeight = false, // on desktop, always use the max height instead of fitting the content
}) {
  const theme = useTheme();
  const downSm = useMediaQuery(theme.breakpoints.down("sm"));
  const { i18nRef } = useContext(I18nContext);
  return (
    <Dialog
      fullScreen={downSm}
      open={isOpen}
      sx={{ overflow: "hidden" }}
      onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        const primaryAction = actionsButtonArray?.[1];
        if (
          primaryAction?.props?.actionFn &&
          !primaryAction.props?.isDisabled
        ) {
          event.preventDefault();
          primaryAction.props.actionFn();
        }
      }}
      slotProps={{
        paper: {
          component: "form",
          sx: {
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            // MUI's own default max-height for a non-fullscreen dialog
            ...(fullHeight && !downSm && { height: "calc(100% - 64px)" }),
          },
        },
      }}
      maxWidth={"sm"}
      fullWidth={true}
    >
      <DialogTitle
        sx={{
          backgroundColor: theme.palette.primary.main,
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        {downSm && (
          <IconButton
            sx={{ color: theme.palette.primary.contrastText }}
            disabled={actionsButtonArray?.[0]?.props?.isDisabled}
            onClick={() => {
              closeFn();
            }}
          >
            <CloseIcon />
          </IconButton>
        )}
        <Typography
          variant="h6"
          sx={{ color: theme.palette.primary.contrastText }}
          component="div"
        >
          {titleLabel}
        </Typography>

        {actionsButtonArray &&
          downSm &&
          actionsButtonArray[1] &&
          React.cloneElement(actionsButtonArray[1], {
            sx: {
              ...actionsButtonArray[1].props.sx,
              marginInlineStart: "auto",
              color: `${theme.palette.primary.contrastText} !important`,
            },
          })}
      </DialogTitle>

      {(header || requiredFieldsLabel) && (
        <Box
          sx={{
            py: 2,
            px: 3,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          {requiredFieldsLabel && (
            <Typography variant="subtitle2">
              {doI18n(`library:pankosmia-rcl:required_field`, i18nRef.current)}
            </Typography>
          )}
          {header}
        </Box>
      )}

      <DialogContent
        sx={{
          pb: "16px !important",
          pt: header || requiredFieldsLabel ? "0px" : "16px !important",
          flex: 1,
          minHeight: 0,
        }}
      >
        {children}
      </DialogContent>
      {!downSm && <Divider />}
      {!downSm && (
        <DialogActions>
          {actionsButtonArray && actionsButtonArray.map((b) => b)}
        </DialogActions>
      )}
    </Dialog>
  );
}
