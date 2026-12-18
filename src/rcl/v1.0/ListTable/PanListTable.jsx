import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import PanPillTypography from "./PanPillTypography";
import { doI18n } from "pankosmia-lib/i18n";
import { useContext, useEffect, useRef, useState } from "react";
import I18nContext from "../../contexts/i18nContext";
import NetContext from "../../contexts/netContext";
import useResponsiveVariables from "../responsiveVariable";
import useResourceUpdates from "./useResourceUpdates";
import { InfoOutlined, Refresh, Update } from "@mui/icons-material";
import PanAdvancedDialog from "../Dialog/PanAdvancedDialog";
import PanDialogActionsArray from "../Dialog/PanDialogActionsArray";
import PanDialogInternetRequired from "../Dialog/PanDialogInternetRequired";
import PanRepoInfo from "../AboutBurrito/PanRepoInfo";
import { getJson, postEmpty } from "pankosmia-lib/http";
import { debugContext } from "../..";

// Every event ButtonBase listens to (ripple, click, keyboard, focus ring).
// Stopping them on the actions area keeps its buttons from touching the row.
const stopRowEvents = {
  onClick: (e) => e.stopPropagation(),
  onMouseDown: (e) => e.stopPropagation(),
  onMouseUp: (e) => e.stopPropagation(),
  onTouchStart: (e) => e.stopPropagation(),
  onTouchEnd: (e) => e.stopPropagation(),
  onKeyDown: (e) => e.stopPropagation(),
  onKeyUp: (e) => e.stopPropagation(),
  onFocus: (e) => e.stopPropagation(),
  onBlur: (e) => e.stopPropagation(),
};

/**
 * @param list                 array of burrito summaries
 * @param renderStartIcon      optional (entry) => node, icon shown at the start of
 *                             each row (e.g. download / downloading / downloaded).
 *                             It is not a button: clicking it clicks the row
 *                             (onItemClick)
 * @param IconButtonSecondary  optional node shown after the info button (e.g. the 3-dots)
 * @param renderSecondaryAction optional (entry) => node shown after the info button;
 *                             takes precedence over IconButtonSecondary
 * @param onItemClick          optional (entry) => void, called when a row is clicked
 * @param infoReadOnly         true (default) → the info dialog is view only,
 *                             false → the user can switch to edit mode in it
 * @param onInfoSaved          optional (updatedSummary) => void, called after a save
 *                             in the info dialog
 * @param updateFunction       optional (params, remoteRepoPath, postType) => Promise<{ ok, status, error }>
 *                             same function as PanDownload's `downloadFunction`.
 *                             When given, a "Check updates" button is shown above
 *                             the list, and an "Update" line under each row that
 *                             can be updated
 * @param onUpdated            optional (entry) => void, called after a successful
 *                             update (e.g. to reload the summaries)
 * @param showCopyright       optional boolean, whether to show the copyright's tab in the info dialog
 */
export default function PanListTable({
  list,
  renderStartIcon = null,
  IconButtonSecondary = null,
  renderSecondaryAction,
  onItemClick,
  infoReadOnly = true,
  onInfoSaved,
  updateFunction,
  onUpdated,
  showCopyright = true,
}) {
  const { i18nRef } = useContext(I18nContext);
  const { enabledRef } = useContext(NetContext);
  const { debugRef } = useContext(debugContext);
  const canUpdate = Boolean(updateFunction);
  const { updates, checking, checkUpdates, updateEntry } = useResourceUpdates({
    list,
    updateFunction,
    onUpdated,
  });
  const { panGapContentMedium, panGapContentSmall } = useResponsiveVariables();
  const theme = useTheme();
  const downSm = useMediaQuery(theme.breakpoints.down("sm"));
  const [infoEntry, setInfoEntry] = useState(null); // entry shown in the dialog

  // Internet required dialog: the action waits here until the user accepts
  const [internetRequired, setInternetRequired] = useState(false);
  const pendingActionRef = useRef(null);

  const [productName, setProductName] = useState("");

  useEffect(() => {
    getJson("/api/version")
      .then((data) => setProductName(data.json.product_name))
      .catch((err) => console.error("Error :", err));
  }, []);

  // Runs the action now if online, otherwise asks for internet first
  const requireInternet = (action) => {
    if (enabledRef.current) {
      action();
    } else {
      pendingActionRef.current = action;
      setInternetRequired(true);
    }
  };

  const handleInternetAccepted = async () => {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    const response = await postEmpty("/api/net/enable", debugRef.current);
    if (response?.ok !== false) {
      action?.(); // e.g. checkUpdates, or updateEntry(e)
    }
  };

  const isRtl = theme.direction === "rtl";
  const clickable = Boolean(onItemClick);
  const t = (key) => doI18n(key, i18nRef.current);

  if (!list) {
    return <CircularProgress />;
  }

  // Nothing to show (no update button either: there is nothing to check)
  if (list.length === 0) {
    return (
      <Typography
        variant="caption"
        color="textSecondary"
        sx={{ display: "block", px: 1, py: 1 }}
      >
        {t("library:pankosmia-rcl:list_empty")}
      </Typography>
    );
  }

  return (
    <>
      {canUpdate && (
        <Button
          variant="contained"
          color="secondary"
          startIcon={<Refresh />}
          loading={checking}
          loadingPosition="start"
          onClick={() => requireInternet(checkUpdates)}
          sx={{ mt: 2 }}
        >
          {t("library:pankosmia-rcl:check_updates")}
        </Button>
      )}

      <List sx={{ width: "100%", minWidth: 0 }}>
        {list.map((e) => {
          const abbreviation = e.abbreviation ?? "";
          const languageCode = e.language_code ?? "";
          const Row = clickable ? ListItemButton : Box;
          const rowProps = clickable
            ? { component: "div", onClick: () => onItemClick(e) }
            : {};
          const updateStatus = updates[e.local_path];
          const showUpdate =
            canUpdate &&
            (updateStatus === "updatable" || updateStatus === "updating");

          return (
            <ListItem
              // abbreviations repeat across entries, the path is unique
              key={e.local_path ?? `${abbreviation}-${languageCode}-${e.name}`}
              disablePadding
              sx={{ display: "block", width: "100%", minWidth: 0 }}
            >
              <Row
                {...rowProps}
                sx={{
                  display: "flex",
                  alignItems: "flex-start",
                  width: "100%",
                  minWidth: 0,
                  gap: 1,
                  px: 1,
                  // ListItemButton has 8px top/bottom padding by default, a Box has
                  // none: set it on both so clickable and non-clickable rows match
                  py: 1,
                  borderRadius: 1,
                }}
              >
                {/* Start icon: only shows a state, the click goes to the row */}
                {renderStartIcon && (
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      alignSelf: "center", // the Row uses flex-start, the design centers the icon
                      flexShrink: 0,
                      width: 40,
                      color: "action.active",
                    }}
                  >
                    {renderStartIcon(e)}
                  </Box>
                )}

                {/* Content */}
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    flex: "1 1 0%",
                    minWidth: 0,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "row",
                      alignItems: "center",
                      gap: panGapContentMedium,
                      minWidth: 0,
                      overflow: "hidden",
                    }}
                  >
                    <Typography sx={{ flexShrink: 0, fontWeight: "bold" }}>
                      {abbreviation.toUpperCase()}
                    </Typography>

                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: panGapContentSmall,
                        minWidth: 0,
                        overflow: "hidden",
                      }}
                    >
                      <PanPillTypography
                        text={
                          downSm
                            ? languageCode.toUpperCase()
                            : e.language_name
                              ? `${languageCode.toUpperCase()} - ${e.language_name}`
                              : languageCode.toUpperCase()
                        }
                        truncate={true}
                      />

                      <PanPillTypography
                        text={doI18n(
                          `flavors:names:${e.flavor_type}/${e.flavor}`,
                          i18nRef.current,
                        )}
                        truncate={true}
                      />
                    </Box>
                  </Box>

                  <Typography
                    sx={{
                      width: "100%",
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      color: "text.secondary",
                    }}
                  >
                    {isRtl
                      ? `${e.description ? `${e.description} - ` : ""}${e.name}`
                      : `${e.name}${e.description ? ` - ${e.description}` : ""}`}
                  </Typography>
                </Box>

                {/* Actions: must not ripple / select the row */}
                <Box
                  {...stopRowEvents}
                  sx={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    flexShrink: 0,
                    flexGrow: 0,
                    cursor: "default",
                  }}
                >
                  <IconButton onClick={() => setInfoEntry(e)}>
                    <InfoOutlined />
                  </IconButton>
                  {renderSecondaryAction
                    ? renderSecondaryAction(e)
                    : IconButtonSecondary}
                </Box>
              </Row>

              {/* Update line, outside the Row so it never triggers onItemClick */}
              {showUpdate && (
                <List component="div" disablePadding>
                  <ListItemButton
                    component="div"
                    disabled={updateStatus === "updating"}
                    onClick={() => requireInternet(() => updateEntry(e))}
                    // Design: 32px high = 24px content + 8px bottom padding, no top padding.
                    // Left padding: 32px, or 72px when the row has a start icon
                    sx={{
                      boxSizing: "border-box",
                      height: 32,
                      minHeight: 0,
                      pt: 0,
                      pb: "8px",
                      pl: renderStartIcon ? "72px" : "32px",
                      alignItems: "center",
                      borderRadius: 1,
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: 36,
                        height: 24,
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      {updateStatus === "updating" ? (
                        <CircularProgress size={20} />
                      ) : (
                        <Update sx={{ fontSize: 24 }} />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      sx={{ m: 0 }} // default margins would push the height past 24px
                      primary={`${t("library:pankosmia-rcl:update")} ${abbreviation.toUpperCase()}`}
                    />
                  </ListItemButton>
                </List>
              )}
            </ListItem>
          );
        })}
      </List>

      {/* Info dialog, outside the List so its events never reach a row */}
      <PanAdvancedDialog
        titleLabel={`${t("pages:core-contenthandler-generic:about_document")} ${infoEntry?.name ?? ""}`}
        isOpen={Boolean(infoEntry)}
        closeFn={() => setInfoEntry(null)}
        actionsButtonArray={PanDialogActionsArray({
          onlyCloseButton: true,
          closeLabel: t("pages:core-contenthandler-generic:close"),
          closeFn: () => setInfoEntry(null),
        })}
      >
        {infoEntry && (
          <PanRepoInfo
            showCopyright={showCopyright}
            repoSummary={infoEntry}
            readOnly={infoReadOnly}
            onSaved={(updated) => {
              setInfoEntry(updated);
              onInfoSaved?.(updated);
            }}
          />
        )}
      </PanAdvancedDialog>

      {/* Shown when "Check updates" or "Update" is clicked while offline */}
      <PanDialogInternetRequired
        internetRequired={internetRequired}
        // the waiting action is replaced the next time the dialog opens,
        // so closing without accepting needs no cleanup
        setInternetRequired={setInternetRequired}
        ActionButton={handleInternetAccepted}
        nameProduct={productName}
      />
    </>
  );
}
