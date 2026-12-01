import { TextField, type TextFieldProps } from '@mui/material'

/** Native select inside an MUI TextField: accessible, mobile-friendly, and testable. */
export function SelectField({ options, ...props }: TextFieldProps & { options: Record<string, string> }) {
  return (
    <TextField select slotProps={{ select: { native: true }, inputLabel: { shrink: true } }} {...props}>
      {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </TextField>
  )
}
