import {
  Box,
  Button,
  CircularProgress,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { postJson } from "pankosmia-lib/http";
import { doI18n } from "pankosmia-lib/i18n";

import {
  PanPillTypography,
  PanLanguagePickerWrapper,
  PanCopyrightWrapper,
} from "../..";

import {
  parseCopyright,
  buildCopyrightString,
} from "../CreationComponents/PanCopyright/PanCopyrightUtils";

import I18nContext from "../../contexts/i18nContext";
import DebugContext from "../../contexts/debugContext";

import { useContext, useEffect, useState, useMemo } from "react";

const editMode = true; // passed to the copyright helpers

/**
 * @param repoSummary      burrito summary of the repo (same shape as
 *                         /api/burrito/metadata/summary/<path>), must contain
 *                         `local_path` (or `path`), used for saving
 * @param readOnly         true → view only, no edit button
 * @param defaultEditMode  start in edit mode (ignored when readOnly)
 * @param onSaved          (updatedSummary) => void, called after a successful save
 *                         with the summary merged with the saved values
 * @param renderActions    optional ({ isEditMode, canSave, isSaving, save, cancel }) => node
 *                         replaces the default Save button (return null to hide it)
 */
export default function PanRepoInfo({
  repoSummary,
  readOnly = false,
  defaultEditMode = false,
  onSaved,
  renderActions,
}) {
  const { i18nRef } = useContext(I18nContext);
  const { debugRef } = useContext(DebugContext);
  const t = (key) => doI18n(key, i18nRef.current);

  // Local copy, so the view shows the saved values even if the parent
  // does not push a new repoSummary back
  const [base, setBase] = useState(repoSummary);
  const repoPath = base?.local_path ?? base?.path;

  const [tab, setTab] = useState("details");
  const [editModeState, setEditModeState] = useState(defaultEditMode);
  const [isSaving, setIsSaving] = useState(false);

  const isEditMode = !readOnly && editModeState;
  const isReadOnly = !isEditMode;

  /* Details */
  const [details, setDetails] = useState({
    abbreviation: "",
    name: "",
    description: "",
  });

  /* Language */
  const [currentLanguage, setCurrentLanguage] = useState({
    language_code: "",
    language_name: "",
    script_direction: "",
  });
  const [languageIsValid, setLanguageIsValid] = useState(false);

  /* Copyright */
  const [copyright, setCopyright] = useState();
  const [optionCopyright, setOptionCopyright] = useState();

  /* Field rules: return an i18n key when invalid, or null when valid */
  const validateAbbreviation = (value) => {
    if (value.trim() === "")
      return "pages:core-contenthandler-generic:required_field";
    // TODO: add the real abbreviation rules here (pattern, length, ...)
    return null;
  };

  const validateName = (value) => {
    if (value.trim() === "")
      return "pages:core-contenthandler-generic:required_field";
    // TODO: add the real name rules here
    return null;
  };

  const abbreviationError = validateAbbreviation(details.abbreviation);
  const nameError = validateName(details.name);

  /* Validity per tab */
  const detailsIsValid = !abbreviationError && !nameError;
  const copyrightIsValid =
    optionCopyright !== "free" || (copyright?.free_text ?? "").trim() !== "";

  const tabIsValid = {
    details: detailsIsValid,
    language: languageIsValid,
    copyright: copyrightIsValid,
  };
  const allIsValid = Object.values(tabIsValid).every(Boolean);
  const canSave = isEditMode && allIsValid && !isSaving;

  /* Rows displayed in view mode on the Details tab */
  const detailsRows = [
    {
      label: "pages:core-contenthandler-generic:abbreviation",
      value: details.abbreviation,
    },
    {
      label: "pages:core-contenthandler-generic:repo_name",
      value: details.name,
    },
    {
      label: "pages:core-contenthandler-generic:description",
      value: details.description,
    },
  ];

  /* Derived info shown in the pills */
  const repoInfo = useMemo(() => {
    if (!base) return null;
    return {
      ...base,
      nBooks: base.book_codes?.length ?? 0,
    };
  }, [base]);

  /* ---------------------------- syncing ---------------------------- */
  // Fill (or reset) every tab from a summary
  const initFromSummary = (data) => {
    setDetails({
      abbreviation: data.abbreviation ?? "",
      name: data.name ?? "",
      description: data.description ?? "",
    });
    setCurrentLanguage({
      language_code: data.language_code ?? "",
      language_name: data.language_name ?? "",
      script_direction: data.script_direction ?? "",
    });
    if (data.copyright !== undefined) {
      const parsed = parseCopyright(data.copyright, { editMode });
      setCopyright(parsed.copyright);
      setOptionCopyright(parsed.optionCopyright);
    }
  };

  // A new summary comes from the parent
  // ⚠️ keep the object stable in the parent (state / useMemo), otherwise
  // every parent render would reset what the user is typing
  useEffect(() => {
    setBase(repoSummary);
  }, [repoSummary]);

  useEffect(() => {
    if (base) initFromSummary(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base]);

  // A different repo: back to the first tab and the default mode
  useEffect(() => {
    setTab("details");
    setEditModeState(defaultEditMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repoPath]);

  /* ---------------------------- actions ---------------------------- */
  const handleTabChange = (_event, newValue) => {
    // In edit mode, stay on the current tab while its fields are invalid
    if (isEditMode && !tabIsValid[tab]) return;
    setTab(newValue);
  };

  const cancel = () => {
    initFromSummary(base);
    setEditModeState(false);
  };

  const handleToggleEditMode = () => {
    if (isEditMode) {
      cancel(); // leaving edit mode cancels the changes
    } else {
      setEditModeState(true);
    }
  };

  // Body sent to POST /api/burrito/metadata/edit/<repo_path>
  const buildEditPayload = () => ({
    abbreviation: details.abbreviation.trim(),
    name: details.name.trim(),
    description: details.description,
    language_code: currentLanguage.language_code,
    language_name: currentLanguage.language_name,
    script_direction: currentLanguage.script_direction,
    copyright: copyright
      ? (buildCopyrightString(optionCopyright, copyright) ?? "")
      : "",
  });

  const save = async () => {
    if (!canSave) return;
    setIsSaving(true);
    try {
      const payload = buildEditPayload();
      const response = await postJson(
        `/api/burrito/metadata/edit/${repoPath}`,
        JSON.stringify(payload),
        debugRef.current,
      );
      if (response.ok) {
        const updated = { ...base, ...payload };
        setBase(updated);
        setEditModeState(false);
        onSaved?.(updated);
      } else {
        console.error(
          t("pages:core-contenthandler-generic:error_data"),
          response,
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  /* ----------------------------- render ----------------------------- */
  if (!repoInfo) {
    return <CircularProgress />;
  }

  const actions = renderActions ? (
    renderActions({ isEditMode, canSave, isSaving, save, cancel })
  ) : isEditMode ? (
    <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
      <Button variant="contained" disabled={!canSave} onClick={save}>
        {t("pages:core-contenthandler-generic:edit")}
      </Button>
    </Box>
  ) : null;

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 2,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Tabs value={tab} onChange={handleTabChange}>
          <Tab
            value="details"
            label={t("pages:core-contenthandler-generic:details")}
          />
          <Tab
            value="language"
            label={t("pages:core-contenthandler-generic:language")}
          />
          <Tab
            value="copyright"
            label={t("pages:core-contenthandler-generic:copyright")}
          />
        </Tabs>

        {!readOnly && (
          <Button
            size="small"
            variant={isEditMode ? "contained" : "outlined"}
            onClick={handleToggleEditMode}
          >
            {t("pages:core-contenthandler-generic:edit_mode")}
          </Button>
        )}
      </Box>

      {/* ---------- DETAILS ---------- */}
      {tab === "details" && (
        <Stack spacing={2}>
          <Stack direction="row" spacing={1}>
            {repoInfo.flavor && (
              <PanPillTypography
                text={t(
                  `flavors:names:${repoInfo.flavor_type}/${repoInfo.flavor}`,
                )}
              />
            )}
            {repoInfo.generated_date && (
              <PanPillTypography
                text={`${t("pages:core-contenthandler-generic:dateUdapted")} ${repoInfo.generated_date}`}
              />
            )}
          </Stack>

          {isReadOnly ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {detailsRows.map(({ label, value }) => (
                <Box key={label}>
                  <Typography
                    variant="caption"
                    sx={{ display: "block", color: "text.secondary" }}
                  >
                    {t(label)}
                  </Typography>
                  <Typography variant="body1" sx={{ whiteSpace: "pre-wrap" }}>
                    {value}
                  </Typography>
                </Box>
              ))}
            </Box>
          ) : (
            <>
              <TextField
                fullWidth
                required
                error={!!abbreviationError}
                helperText={abbreviationError ? t(abbreviationError) : " "}
                label={t("pages:core-contenthandler-generic:abbreviation")}
                value={details.abbreviation}
                onChange={(e) =>
                  setDetails((d) => ({ ...d, abbreviation: e.target.value }))
                }
              />
              <TextField
                fullWidth
                required
                error={!!nameError}
                helperText={nameError ? t(nameError) : " "}
                label={t("pages:core-contenthandler-generic:repo_name")}
                value={details.name}
                onChange={(e) =>
                  setDetails((d) => ({ ...d, name: e.target.value }))
                }
              />
              <TextField
                fullWidth
                label={t("pages:core-contenthandler-generic:description")}
                value={details.description}
                onChange={(e) =>
                  setDetails((d) => ({ ...d, description: e.target.value }))
                }
              />
            </>
          )}
        </Stack>
      )}

      {/* ---------- LANGUAGE ---------- */}
      {tab === "language" && (
        <PanLanguagePickerWrapper
          currentLanguage={currentLanguage}
          setCurrentLanguage={setCurrentLanguage}
          setIsValid={setLanguageIsValid}
          readOnly={isReadOnly}
        />
      )}

      {/* ---------- COPYRIGHT ---------- */}
      {tab === "copyright" && (
        <PanCopyrightWrapper
          optionCopyright={optionCopyright}
          setOptionCopyright={setOptionCopyright}
          copyright={copyright}
          setCopyright={setCopyright}
          readOnly={isReadOnly}
          editMode={editMode}
        />
      )}

      {actions}
    </Box>
  );
}
