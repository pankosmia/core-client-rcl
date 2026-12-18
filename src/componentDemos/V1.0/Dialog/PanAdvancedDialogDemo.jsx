import { useContext, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  DialogContentText,
  FormControlLabel,
  Grid,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";

import PanAdvancedDialog from "../../../rcl/v1.0/Dialog/PanAdvancedDialog";
import TypographyContext from "../../../rcl/contexts/typographyContext";
import PanDialogActionsArray from "../../../rcl/v1.0/Dialog/PanDialogActionsArray";
import { postEmpty } from "pankosmia-lib/http";

export default function PanAdvancedDialogDemo() {
  const [openDialog1, setOpenDialog1] = useState(false);
  const [openCloseButtonDialog, setOpenCloseButtonDialog] = useState(false);
  const [openActionButtonDialog, setOpenActionButtonDialog] = useState(false);
  const [isCloseDisabled, setIsCloseDisabled] = useState(true);
  const [isActionDisabled, setIsActionDisabled] = useState(true);
  const [actionCount, setActionCount] = useState(0);
  const [disabledActionCount, setDisabledActionCount] = useState(0);
  const theme = useTheme();

  const { typographyRef } = useContext(TypographyContext);

  const handleAction = () => {
    setActionCount((count) => count + 1);
    console.log("button pressed");
  };

  const test = Array.from({ length: 30 }, (_, index) => index + 1);

  return (
    <Grid container spacing={8}>
      <Grid size={4}>
        <Button
          variant="contained"
          onClick={() => {
            setOpenDialog1(true);
          }}
        >
          Test PanAdvancedDialog
        </Button>

        <PanAdvancedDialog
          titleLabel="A Pointless Dialog"
          isOpen={openDialog1}
          requiredFieldsLabel
          header={
            <Box
              sx={{
                backgroundColor: theme.palette.secondary.main,

                height: "40px",
                width: "auto",
              }}
            >
              40 px of height header that is sticky
            </Box>
          }
          closeFn={() => setOpenDialog1(false)}
          actionsButtonArray={PanDialogActionsArray({
            actionLabel: "Do it!",
            closeFn: () => setOpenDialog1(false),
            closeLabel: "Don't do it!",
            closeOnAction: false,
            actionFn: handleAction,
          })}
        >
          <DialogContentText sx={{ mb: 2 }}>
            Press <strong>Enter</strong> anywhere in this dialog to execute
            <strong> Do it!</strong>.
          </DialogContentText>

          <Typography sx={{ mb: 2 }}>
            Action count: <strong>{actionCount}</strong>
          </Typography>

          <Button
            sx={{ mr: 1 }}
            onClick={() => {
              postEmpty(
                `/api/settings/typography/${typographyRef.current.font_set}/${typographyRef.current.size}/rtl`,
              );
            }}
          >
            RTL
          </Button>

          <Button
            onClick={() => {
              postEmpty(
                `/api/settings/typography/${typographyRef.current.font_set}/${typographyRef.current.size}/ltr`,
              );
            }}
          >
            LTR
          </Button>

          <TextField fullWidth label="Test input" sx={{ mt: 3, mb: 3 }} />

          <TextField
            fullWidth
            multiline
            minRows={4}
            label="Textarea"
            placeholder="Enter should NOT submit from here"
            sx={{ mb: 3 }}
          />

          {test.map((value) => (
            <Typography key={value}>{value}</Typography>
          ))}
        </PanAdvancedDialog>
      </Grid>

      <Grid size={4}>
        <Button
          variant="contained"
          onClick={() => setOpenCloseButtonDialog(true)}
        >
          Test disabled close button
        </Button>

        <PanAdvancedDialog
          titleLabel="Close button state"
          isOpen={openCloseButtonDialog}
          closeFn={() => setOpenCloseButtonDialog(false)}
          actionsButtonArray={PanDialogActionsArray({
            closeFn: () => setOpenCloseButtonDialog(false),
            closeLabel: "Close",
            onlyCloseButton: true,
            isCloseDisabled,
          })}
        >
          <DialogContentText sx={{ mb: 2 }}>
            Toggle this checkbox to enable or disable the only button in the
            dialog.
          </DialogContentText>
          <FormControlLabel
            control={
              <Checkbox
                checked={isCloseDisabled}
                onChange={(event) => setIsCloseDisabled(event.target.checked)}
              />
            }
            label="Disable close button"
          />
        </PanAdvancedDialog>
      </Grid>

      <Grid size={4}>
        <Button
          variant="contained"
          onClick={() => setOpenActionButtonDialog(true)}
        >
          Test disabled action button
        </Button>

        <PanAdvancedDialog
          titleLabel="Action button state"
          isOpen={openActionButtonDialog}
          closeFn={() => setOpenActionButtonDialog(false)}
          actionsButtonArray={PanDialogActionsArray({
            actionFn: () => setDisabledActionCount((count) => count + 1),
            actionLabel: "Action",
            closeFn: () => setOpenActionButtonDialog(false),
            closeLabel: "Close",
            closeOnAction: false,
            isDisabled: isActionDisabled,
          })}
        >
          <DialogContentText sx={{ mb: 2 }}>
            Toggle this checkbox to enable or disable the action button.
          </DialogContentText>
          <FormControlLabel
            control={
              <Checkbox
                checked={isActionDisabled}
                onChange={(event) => setIsActionDisabled(event.target.checked)}
              />
            }
            label="Disable action button"
          />
          <Typography sx={{ mt: 2 }}>
            Action count: <strong>{disabledActionCount}</strong>
          </Typography>
        </PanAdvancedDialog>
      </Grid>
    </Grid>
  );
}
