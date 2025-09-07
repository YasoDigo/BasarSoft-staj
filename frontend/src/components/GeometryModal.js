import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
} from '@mui/material';

const GeometryModal = ({
  open,
  onClose,
  onSave,
  geometryType,
  coordinates,
  editMode = false,
  initialData = null,
}) => {
  const [name, setName] = useState(
    editMode && initialData ? initialData.name : ''
  );
  const [description, setDescription] = useState('');

  const handleSave = () => {
    if (!name.trim()) {
      alert('Lütfen bir isim giriniz!');
      return;
    }

    const wkt = generateWKT(geometryType, coordinates);

    onSave({
      name: name.trim(),
      wkt: wkt,
      description: description.trim(),
    });

    // Reset form
    setName('');
    setDescription('');
    onClose();
  };

  const generateWKT = (type, coords) => {
    switch (type) {
      case 'Point':
        return `POINT(${coords[0]} ${coords[1]})`;
      case 'LineString':
        const lineCoords = coords.map((c) => `${c[0]} ${c[1]}`).join(', ');
        return `LINESTRING(${lineCoords})`;
      case 'Polygon':
        const polygonCoords = coords[0]
          .map((c) => `${c[0]} ${c[1]}`)
          .join(', ');
        return `POLYGON((${polygonCoords}))`;
      default:
        return '';
    }
  };

  const formatCoordinates = (type, coords) => {
    switch (type) {
      case 'Point':
        return `${coords[0].toFixed(6)}, ${coords[1].toFixed(6)}`;
      case 'LineString':
        return coords
          .map((c) => `(${c[0].toFixed(6)}, ${c[1].toFixed(6)})`)
          .join(' → ');
      case 'Polygon':
        return `${coords[0].length} köşe`;
      default:
        return 'Bilinmeyen';
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {editMode ? 'Düzenle' : 'Yeni'} {geometryType}
      </DialogTitle>

      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            autoFocus
            label="İsim"
            fullWidth
            variant="outlined"
            value={name}
            onChange={(e) => setName(e.target.value)}
            inputProps={{ maxLength: 14 }}
            helperText={`${name.length}/14 karakter`}
          />

          <TextField
            label="Açıklama (Opsiyonel)"
            fullWidth
            variant="outlined"
            multiline
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <Box>
            <Typography variant="subtitle2" color="text.secondary">
              Geometri Tipi: {geometryType}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Koordinatlar:{' '}
              {coordinates
                ? formatCoordinates(geometryType, coordinates)
                : 'Yok'}
            </Typography>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>İptal</Button>
        <Button onClick={handleSave} variant="contained">
          {editMode ? 'Güncelle' : 'Kaydet'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default GeometryModal;
