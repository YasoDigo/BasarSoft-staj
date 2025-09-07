import React, { useState } from 'react';
import { pointService } from '../services/api';

const InfoModal = ({ open, onClose, feature, onUpdate, onMoveFeature }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    if (open && feature) {
      setEditedName(feature.name);
      setIsEditing(false);
    }
  }, [open, feature]);

  if (!open || !feature) return null;

  const handleEdit = () => {
    setIsEditing(true);
    setEditedName(feature.name);
  };

  const handleMove = () => {
    if (onMoveFeature) {
      onMoveFeature(feature);
      onClose();
    }
  };

  const handleSave = async () => {
    if (!editedName.trim()) {
      window.toaster?.warning('İsim boş olamaz!');
      return;
    }

    if (editedName.length > 14) {
      window.toaster?.warning('İsim 14 karakterden fazla olamaz!');
      return;
    }

    setIsLoading(true);
    try {
      const response = await pointService.update(feature.id, {
        name: editedName.trim(),
        wkt: feature.wkt,
      });

      if (response.data.success) {
        window.toaster?.success('Başarıyla güncellendi!');
        if (onUpdate) {
          onUpdate();
        }
        onClose();
      } else {
        window.toaster?.error('Güncelleme hatası: ' + response.data.message);
      }
    } catch (error) {
      console.error('Update error:', error);
      window.toaster?.error('Güncelleme sırasında hata oluştu!');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedName(feature.name);
  };

  const modalStyle = {
    position: 'fixed',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
    zIndex: 2000,
    width: '320px',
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

  const fieldStyle = {
    marginBottom: '12px',
  };

  const labelStyle = {
    display: 'block',
    fontWeight: 'bold',
    marginBottom: '4px',
    color: '#333',
    fontSize: '12px',
  };

  const inputStyle = {
    width: '100%',
    padding: '8px',
    border: '2px solid #007bff',
    borderRadius: '4px',
    fontSize: '14px',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  };

  const textStyle = {
    padding: '8px',
    backgroundColor: '#f8f9fa',
    border: '1px solid #ddd',
    borderRadius: '4px',
    color: '#333',
    fontSize: '14px',
    minHeight: '20px',
  };

  const wktStyle = {
    ...textStyle,
    fontFamily: 'monospace',
    fontSize: '11px',
    maxHeight: '60px',
    overflowY: 'auto',
    wordBreak: 'break-all',
  };

  const buttonStyle = {
    padding: '6px 12px',
    margin: '0 4px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 'bold',
  };

  const editButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#007bff',
    color: 'white',
  };

  const moveButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#ffc107',
    color: 'white',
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

  const closeButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#dc3545',
    color: 'white',
  };

  return (
    <>
      <div style={overlayStyle} onClick={onClose} />
      <div style={modalStyle}>
        <h3
          style={{
            margin: '0 0 15px 0',
            fontSize: '16px',
            color: '#333',
          }}
        >
          Feature Bilgileri
        </h3>

        <div style={fieldStyle}>
          <label style={labelStyle}>İsim:</label>
          {isEditing ? (
            <>
              <input
                type="text"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                style={inputStyle}
                maxLength={14}
                autoFocus
              />
              <small style={{ color: '#666', fontSize: '10px' }}>
                {editedName.length}/14
              </small>
            </>
          ) : (
            <div style={textStyle}>{feature.name}</div>
          )}
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>ID:</label>
          <div style={textStyle}>{feature.id}</div>
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>WKT:</label>
          <div style={wktStyle}>{feature.wkt}</div>
        </div>

        <div
          style={{
            textAlign: 'right',
            borderTop: '1px solid #e0e0e0',
            paddingTop: '12px',
            marginTop: '15px',
          }}
        >
          {isEditing ? (
            <>
              <button
                style={cancelButtonStyle}
                onClick={handleCancel}
                disabled={isLoading}
              >
                Vazgeç
              </button>
              <button
                style={saveButtonStyle}
                onClick={handleSave}
                disabled={isLoading}
              >
                {isLoading ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </>
          ) : (
            <>
              <button style={editButtonStyle} onClick={handleEdit}>
                Düzenle
              </button>
              <button style={moveButtonStyle} onClick={handleMove}>
                Yer Değiştir
              </button>
              <button style={closeButtonStyle} onClick={onClose}>
                Kapat
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default InfoModal;
