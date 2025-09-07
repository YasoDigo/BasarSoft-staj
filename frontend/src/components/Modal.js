import React, { useState, useEffect, useCallback } from 'react';
import { pointService } from '../services/api';

const Modal = ({ open, onClose, data, onSaved }) => {
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
    }
  }, [open]);

  const generateWKT = useCallback((geometryType, coordinates) => {
    switch (geometryType) {
      case 'Point':
        return `POINT(${coordinates[0]} ${coordinates[1]})`;
      case 'LineString':
        const lineCoords = coordinates.map((c) => `${c[0]} ${c[1]}`).join(', ');
        return `LINESTRING(${lineCoords})`;
      case 'Polygon':
        const polygonCoords = coordinates[0]
          .map((c) => `${c[0]} ${c[1]}`)
          .join(', ');
        return `POLYGON((${polygonCoords}))`;
      default:
        return '';
    }
  }, []);

  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      window.toaster?.warning('Lütfen bir isim giriniz!');
      return;
    }

    if (name.length > 14) {
      window.toaster?.warning('İsim 14 karakterden fazla olamaz!');
      return;
    }

    setIsLoading(true);

    try {
      const wkt = generateWKT(data.geometryType, data.coordinates);

      const response = await pointService.add({
        name: name.trim(),
        wkt: wkt,
      });

      if (response.data.success) {
        window.toaster?.success('Nokta başarıyla kaydedildi!');

        // Modal'ı kapat
        onClose();

        // Parent component'te reloadPoints çağır
        if (onSaved) {
          onSaved();
        }
      } else {
        window.toaster?.error('Kaydetme hatası: ' + response.data.message);
      }
    } catch (error) {
      console.error('Save error:', error);
      window.toaster?.error('Kaydetme sırasında hata oluştu!');
    } finally {
      setIsLoading(false);
    }
  }, [name, data, onClose, onSaved, generateWKT]);

  // ESC ve Enter tuşları için keyboard handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && !isLoading) {
        handleSave();
      }
    };

    // Modal açıkken event listener'ı ekle
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
    }

    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, isLoading, onClose, handleSave]);

  // Input için sadece Enter tuşu kontrolü (keyPress eventi)
  const handleKeyPress = useCallback(
    (e) => {
      if (e.key === 'Enter' && !isLoading) {
        handleSave();
      }
    },
    [isLoading, handleSave]
  );

  if (!open || !data) return null;

  const modalStyle = {
    position: 'fixed',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    backgroundColor: 'white',
    padding: '30px',
    borderRadius: '10px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
    zIndex: 2000,
    minWidth: '300px',
  };

  const overlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 1999,
  };

  const inputStyle = {
    width: '100%',
    padding: '10px',
    border: '2px solid #ddd',
    borderRadius: '5px',
    fontSize: '16px',
    marginBottom: '15px',
  };

  const buttonStyle = {
    padding: '10px 20px',
    margin: '0 10px',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
  };

  const saveButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#28a745',
    color: 'white',
  };

  const cancelButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#6c757d',
    color: 'white',
  };

  return (
    <>
      <div style={overlayStyle} onClick={onClose} />
      <div style={modalStyle}>
        <h3 style={{ marginTop: 0, marginBottom: '20px' }}>
          Yeni {data.geometryType} Ekle
        </h3>

        <div style={{ marginBottom: '15px' }}>
          <label
            style={{
              display: 'block',
              marginBottom: '5px',
              fontWeight: 'bold',
            }}
          >
            İsim (maksimum 14 karakter):
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Nokta ismini girin..."
            style={inputStyle}
            maxLength={14}
            autoFocus
          />
          <small style={{ color: '#666' }}>{name.length}/14 karakter</small>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <small style={{ color: '#666' }}>
            Geometri Tipi: {data.geometryType}
          </small>
        </div>

        <div style={{ textAlign: 'right' }}>
          <button
            style={cancelButtonStyle}
            onClick={onClose}
            disabled={isLoading}
          >
            İptal
          </button>
          <button
            style={saveButtonStyle}
            onClick={handleSave}
            disabled={isLoading}
          >
            {isLoading ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </div>

        <div
          style={{
            marginTop: '10px',
            fontSize: '12px',
            color: '#666',
            textAlign: 'center',
          }}
        >
          Enter: Kaydet | Esc: İptal
        </div>
      </div>
    </>
  );
};

export default Modal;
