import React from 'react';

const DeleteConfirmModal = ({ open, onClose, onConfirm, selectedFeature }) => {
  if (!open || !selectedFeature) return null;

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

  const buttonStyle = {
    padding: '10px 20px',
    margin: '0 10px',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
  };

  const confirmButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#dc3545',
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
        <h3 style={{ marginTop: 0, marginBottom: '20px', color: '#dc3545' }}>
          Silme Onayı
        </h3>

        <p style={{ marginBottom: '20px' }}>
          <strong>{selectedFeature.name}</strong> öğesini silmek istediğinizden
          emin misiniz?
        </p>

        <div style={{ fontSize: '14px', color: '#666', marginBottom: '20px' }}>
          ID: {selectedFeature.id} | Tip: {selectedFeature.geometryType}
        </div>

        <div style={{ textAlign: 'right' }}>
          <button style={cancelButtonStyle} onClick={onClose}>
            Hayır
          </button>
          <button style={confirmButtonStyle} onClick={onConfirm}>
            Evet, Sil
          </button>
        </div>
      </div>
    </>
  );
};

export default DeleteConfirmModal;
