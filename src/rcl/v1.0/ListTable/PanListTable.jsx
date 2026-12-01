import {
  Box,
  CircularProgress,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import PanPillTypography from "./PanPillTypography";
import { doI18n } from "pankosmia-lib/i18n";
import { useContext, useState } from "react";
import I18nContext from "../../contexts/i18nContext";
import useResponsiveVariables from "../responsiveVariable";
import { InfoOutlined } from "@mui/icons-material";
import PanAdvancedDialog from "../Dialog/PanAdvancedDialog";
import PanDialogActionsArray from "../Dialog/PanDialogActionsArray";
import PanRepoInfo from "../AboutBurrito/PanRepoInfo";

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
 * @param IconButtonSecondary  optional node shown after the info button (e.g. the 3-dots)
 * @param onItemClick          optional (entry) => void, called when a row is clicked
 * @param infoReadOnly         true (default) → the info dialog is view only,
 *                             false → the user can switch to edit mode in it
 * @param onInfoSaved          optional (updatedSummary) => void, called after a save
 *                             in the info dialog
 */
export default function PanListTable({
  list,
  IconButtonSecondary = null,
  onItemClick,
  infoReadOnly = true,
  onInfoSaved,
}) {
  const { i18nRef } = useContext(I18nContext);
  const { panGapContentMedium, panGapContentSmall } = useResponsiveVariables();
  const theme = useTheme();
  const downSm = useMediaQuery(theme.breakpoints.down("sm"));
  const [infoEntry, setInfoEntry] = useState(null); // entry shown in the dialog

  const isRtl = theme.direction === "rtl";
  const clickable = Boolean(onItemClick);
  const t = (key) => doI18n(key, i18nRef.current);

  if (!list) {
    return <CircularProgress />;
  }

  return (
    <>
      <List sx={{ width: "100%", minWidth: 0 }}>
        {list.map((e) => {
          const abbreviation = e.abbreviation ?? "";
          const languageCode = e.language_code ?? "";
          const Row = clickable ? ListItemButton : Box;
          const rowProps = clickable
            ? { component: "div", onClick: () => onItemClick(e) }
            : {};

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
                  borderRadius: 1,
                }}
              >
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
                  {IconButtonSecondary}
                </Box>
              </Row>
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
            repoSummary={infoEntry}
            readOnly={infoReadOnly}
            onSaved={(updated) => {
              setInfoEntry(updated);
              onInfoSaved?.(updated);
            }}
          />
        )}
      </PanAdvancedDialog>
    </>
  );
}
