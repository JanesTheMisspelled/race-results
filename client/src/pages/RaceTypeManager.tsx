import { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  Snackbar,
  Alert,
  Autocomplete,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  InputAdornment,
} from "@mui/material";
import { Add, Edit, Delete, TrendingUp, Link as LinkIcon, FormatColorReset } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { getRaceTypes, createRaceType, updateRaceType, deleteRaceType, getRaceTypeShadows, createRaceTypeShadow, deleteRaceTypeShadow, splitLabel, parseSplitField, SPLIT_UNITS, contrastText } from "../api";
import type { RaceType, ResultType, RaceTypeShadow } from "../types";
import RaceTypeChip from "../components/RaceTypeChip";

// MUI's default chip: 8% black over a white surface with `text.primary` text.
const DEFAULT_BADGE_BACKGROUND = "#ebebeb";
const DEFAULT_BADGE_FOREGROUND = "#1f1f1f";

// The swatch is the native color picker, showing the effective color; the field
// shows the hex value or "Default", and the reset button returns to the default (null).
function BadgeColorInput({ label, value, fallback, onChange }: {
  label: string;
  value: string | null;
  fallback: string;
  onChange: (value: string | null) => void;
}) {
  return (
    <TextField
      label={label}
      value={value ?? "Default"}
      slotProps={{
        htmlInput: { readOnly: true },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Box
                component="input"
                type="color"
                aria-label={`${label} color`}
                title={`Pick ${label.toLowerCase()} color`}
                value={value ?? fallback}
                onChange={(e) => onChange(e.target.value)}
                sx={{
                  width: 24,
                  height: 24,
                  p: 0,
                  border: "none",
                  bgcolor: "transparent",
                  cursor: "pointer",
                  "&::-webkit-color-swatch-wrapper": { p: 0 },
                  "&::-webkit-color-swatch": { border: "none", borderRadius: "50%", boxShadow: "inset 0 0 0 1px rgba(0, 0, 0, 0.25)" },
                }}
              />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton size="small" edge="end" disabled={value === null} onClick={() => onChange(null)} aria-label={`Reset ${label.toLowerCase()} color`}>
                <FormatColorReset fontSize="small" />
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
      sx={{ width: 200 }}
    />
  );
}

export default function RaceTypeManager() {
  const navigate = useNavigate();
  const [types, setTypes] = useState<RaceType[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<RaceType | null>(null);
  const [formName, setFormName] = useState("");
  const [formFields, setFormFields] = useState<string[]>([]);
  const [formResultType, setFormResultType] = useState<ResultType>("time");
  const [formBackground, setFormBackground] = useState<string | null>(null);
  const [formForeground, setFormForeground] = useState<string | null>(null);
  const [newField, setNewField] = useState("");
  const [newFieldUnit, setNewFieldUnit] = useState("time");
  const [error, setError] = useState("");
  const [shadows, setShadows] = useState<RaceTypeShadow[]>([]);
  const [shadowDiscipline, setShadowDiscipline] = useState("");
  const [shadowTarget, setShadowTarget] = useState<number>(0);

  const loadTypes = async () => setTypes(await getRaceTypes());

  useEffect(() => {
    loadTypes();
  }, []);

  const openCreate = () => {
    setEditingType(null);
    setFormName("");
    setFormFields([]);
    setFormResultType("time");
    setFormBackground(null);
    setFormForeground(null);
    setNewField("");
    setNewFieldUnit("time");
    setShadows([]);
    setShadowDiscipline("");
    setShadowTarget(0);
    setDialogOpen(true);
  };

  const openEdit = async (t: RaceType) => {
    setEditingType(t);
    setFormName(t.name);
    setFormFields([...t.discipline_fields]);
    setFormResultType(t.result_type || "time");
    setFormBackground(t.background_color ?? null);
    setFormForeground(t.foreground_color ?? null);
    setNewField("");
    setNewFieldUnit("time");
    setShadowDiscipline("");
    setShadowTarget(0);
    setShadows([]);
    setDialogOpen(true);
    try {
      setShadows(await getRaceTypeShadows(t.id));
    } catch {
      setError("Failed to load shadow links");
    }
  };

  const addField = () => {
    const name = newField.trim();
    if (!name) return;
    if (name.includes(":")) {
      setError("Field names can't contain ':'");
      return;
    }
    const unit = newFieldUnit.trim().toLowerCase();
    const field = unit && unit !== "time" ? `${name}:${unit}` : name;
    if (!formFields.includes(field)) setFormFields([...formFields, field]);
    setNewField("");
    setNewFieldUnit("time");
  };

  const timeFields = formFields.filter((f) => parseSplitField(f).unit === "time");

  const removeField = (index: number) => {
    setFormFields(formFields.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    try {
      const payload = { name: formName, discipline_fields: formFields, result_type: formResultType, background_color: formBackground, foreground_color: formForeground };
      if (editingType) {
        await updateRaceType(editingType.id, payload);
      } else {
        await createRaceType(payload);
      }
      setDialogOpen(false);
      loadTypes();
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to save");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this race type? Races using this type will be blocked from deletion.")) return;
    try {
      await deleteRaceType(id);
      loadTypes();
    } catch (err: any) {
      setError(err.response?.data?.error || "Cannot delete race type in use");
    }
  };

  const reloadShadows = async (id: number) => {
    try {
      setShadows(await getRaceTypeShadows(id));
    } catch {
      setError("Failed to load shadow links");
    }
  };

  const addShadow = async () => {
    if (!editingType || !shadowDiscipline || !shadowTarget) return;
    try {
      await createRaceTypeShadow(editingType.id, { discipline_field: shadowDiscipline, target_race_type_id: shadowTarget });
      setShadowDiscipline("");
      setShadowTarget(0);
      await reloadShadows(editingType.id);
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to add shadow link");
    }
  };

  const removeShadow = async (shadowId: number) => {
    if (!editingType) return;
    try {
      await deleteRaceTypeShadow(shadowId);
      await reloadShadows(editingType.id);
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to remove shadow link");
    }
  };

  return (
    <>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h4">Race Types</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
          Add Type
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Result Type</TableCell>
              <TableCell>Discipline Fields</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {types.map((t) => (
              <TableRow key={t.id} hover sx={{ cursor: "pointer" }} onClick={() => navigate(`/race-type/${t.id}`)}>
                <TableCell>
                  <RaceTypeChip name={t.name} backgroundColor={t.background_color} foregroundColor={t.foreground_color} sx={{ textTransform: "capitalize" }} />
                </TableCell>
                <TableCell>
                  <Chip
                    label={t.result_type === "points" ? "Points" : t.result_type === "laps" ? "Laps" : t.result_type === "distance" ? "Distance (km)" : t.result_type === "kg" ? "Weight (kg)" : "Time"}
                    size="small"
                    color={t.result_type === "points" ? "warning" : t.result_type === "laps" ? "success" : t.result_type === "distance" ? "secondary" : t.result_type === "kg" ? "error" : "primary"}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>
                  {t.discipline_fields.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">None</Typography>
                  ) : (
                    t.discipline_fields.map((f) => <Chip key={f} label={splitLabel(f)} size="small" sx={{ mr: 0.5 }} />)
                  )}
                </TableCell>
                <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                  <IconButton size="small" onClick={() => navigate(`/race-type/${t.id}`)} title="View history">
                    <TrendingUp fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => openEdit(t)}>
                    <Edit fontSize="small" />
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => handleDelete(t.id)}>
                    <Delete fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingType ? "Edit Race Type" : "Add Race Type"}</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "16px !important" }}>
          <TextField label="Type Name" value={formName} onChange={(e) => setFormName(e.target.value)} fullWidth required />
          <TextField
            select
            label="Result Type"
            value={formResultType}
            onChange={(e) => setFormResultType(e.target.value as ResultType)}
            fullWidth
            required
          >
            <MenuItem value="time">Time — how long it took (lower is better)</MenuItem>
            <MenuItem value="distance">Distance — how far you went (higher is better)</MenuItem>
            <MenuItem value="laps">Laps — how many laps you completed (higher is better)</MenuItem>
            <MenuItem value="points">Points — a competition points total (lower is better)</MenuItem>
            <MenuItem value="kg">Weight — total weight lifted in kg (higher is better)</MenuItem>
          </TextField>
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Discipline Fields (e.g. swim, cycle, run) — time by default, or pick another unit
            </Typography>
            <Box sx={{ display: "flex", gap: 1, mb: 1 }}>
              {formFields.map((f, i) => (
                <Chip key={i} label={splitLabel(f)} onDelete={() => removeField(i)} />
              ))}
            </Box>
            <Box sx={{ display: "flex", gap: 1 }}>
              <TextField size="small" value={newField} onChange={(e) => setNewField(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addField()} placeholder="Add field" sx={{ flexGrow: 1 }} />
              <Autocomplete
                size="small"
                freeSolo
                disableClearable
                options={SPLIT_UNITS}
                value={newFieldUnit}
                onInputChange={(_, value) => setNewFieldUnit(value)}
                sx={{ width: 130 }}
                renderInput={(params) => <TextField {...params} label="Unit" />}
              />
              <Button onClick={addField} disabled={!newField.trim()}>
                Add
              </Button>
            </Box>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Badge Colors</Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 1.5 }}>
              <BadgeColorInput label="Background" value={formBackground} fallback={DEFAULT_BADGE_BACKGROUND} onChange={setFormBackground} />
              <BadgeColorInput
                label="Foreground"
                value={formForeground}
                fallback={formBackground ? contrastText(formBackground) : DEFAULT_BADGE_FOREGROUND}
                onChange={setFormForeground}
              />
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography variant="body2" color="text.secondary">Preview</Typography>
              <RaceTypeChip name={formName.trim() || "Race type"} backgroundColor={formBackground} foregroundColor={formForeground} />
            </Box>
          </Box>

          {editingType && timeFields.length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.5, display: "flex", alignItems: "center", gap: 0.5 }}>
                <LinkIcon fontSize="small" /> Shadow Disciplines
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Mirror a time split into another race type (e.g. Triathlon <em>run</em> → Marathon).
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mb: 1 }}>
                {shadows.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">None yet.</Typography>
                ) : (
                  shadows.map((s) => (
                    <Chip
                      key={s.id}
                      label={`${s.discipline_field} → ${s.target_race_type_name}`}
                      onDelete={() => removeShadow(s.id)}
                      sx={{ textTransform: "capitalize" }}
                    />
                  ))
                )}
              </Box>
              <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
                <FormControl size="small" sx={{ minWidth: 120 }}>
                  <InputLabel>Discipline</InputLabel>
                  <Select
                    value={shadowDiscipline}
                    label="Discipline"
                    onChange={(e) => setShadowDiscipline(e.target.value)}
                  >
                    {timeFields.map((f) => (
                      <MenuItem key={f} value={f} sx={{ textTransform: "capitalize" }}>{f}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl size="small" sx={{ minWidth: 160 }}>
                  <InputLabel>Target Race Type</InputLabel>
                  <Select
                    value={shadowTarget}
                    label="Target Race Type"
                    onChange={(e) => setShadowTarget(Number(e.target.value))}
                  >
                    {types
                      .filter((t) => t.id !== editingType.id)
                      .map((t) => (
                        <MenuItem key={t.id} value={t.id}>
                          <RaceTypeChip name={t.name} backgroundColor={t.background_color} foregroundColor={t.foreground_color} />
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
                <Button onClick={addShadow} startIcon={<Add />} disabled={!shadowDiscipline || !shadowTarget}>
                  Add Link
                </Button>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!formName}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!error} autoHideDuration={4000} onClose={() => setError("")}>
        <Alert severity="error" onClose={() => setError("")}>{error}</Alert>
      </Snackbar>
    </>
  );
}
