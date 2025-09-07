import React from 'react';

const Toolbar = ({
  drawMode,
  onDrawModeChange,
  onMenuToggle,
  sidebarOpen,
  deleteMode,
  onDeleteModeChange,
  editMode,
  onEditModeChange,
  isEditing,
}) => {
  const buttonStyle = {
    padding: '12px 24px',
    margin: '0 8px',
    border: '2px solid #007bff',
    backgroundColor: '#fff',
    color: '#007bff',
    borderRadius: '25px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    transition: 'all 0.3s ease',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  };

  const activeButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#007bff',
    color: '#fff',
    boxShadow: '0 4px 8px rgba(0,123,255,0.3)',
  };

  const editButtonStyle = {
    ...buttonStyle,
    backgroundColor: editMode ? '#ffc107' : '#fff',
    color: editMode ? '#fff' : '#ffc107',
    border: '2px solid #ffc107',
    boxShadow: editMode
      ? '0 4px 8px rgba(255,193,7,0.3)'
      : '0 2px 4px rgba(0,0,0,0.1)',
  };

  const saveButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#28a745',
    color: '#fff',
    border: '2px solid #28a745',
    boxShadow: '0 4px 8px rgba(40,167,69,0.3)',
  };

  const deleteButtonStyle = {
    ...buttonStyle,
    backgroundColor: deleteMode ? '#dc3545' : '#fff',
    color: deleteMode ? '#fff' : '#dc3545',
    border: '2px solid #dc3545',
    boxShadow: deleteMode
      ? '0 4px 8px rgba(220,53,69,0.3)'
      : '0 2px 4px rgba(0,0,0,0.1)',
  };

  const menuButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#28a745',
    color: '#fff',
    border: '2px solid #28a745',
    padding: '12px 16px',
    marginLeft: '16px',
    order: 2,
  };

  const toolbarStyle = {
    position: 'fixed',
    top: '20px',
    right: sidebarOpen ? '400px' : '20px',
    zIndex: 1000,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    padding: '20px',
    borderRadius: '35px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
    display: 'flex',
    alignItems: 'center',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255,255,255,0.2)',
    transition: 'right 0.3s ease',
  };

  return (
    <div style={toolbarStyle}>
      <button
        style={buttonStyle}
        onClick={() => onDrawModeChange(null)}
        title="Reset Cursor"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M2 2L6.71 13.32L8.39 8.39L13.32 6.71L2 2Z"
            fill="black"
            stroke="white"
            strokeWidth="0.5"
          />
        </svg>
      </button>

      <button
        style={drawMode === 'Point' ? activeButtonStyle : buttonStyle}
        onClick={() => onDrawModeChange('Point')}
      >
        Point
      </button>

      <button
        style={drawMode === 'LineString' ? activeButtonStyle : buttonStyle}
        onClick={() => onDrawModeChange('LineString')}
      >
        LineString
      </button>

      <button
        style={drawMode === 'Polygon' ? activeButtonStyle : buttonStyle}
        onClick={() => onDrawModeChange('Polygon')}
      >
        Polygon
      </button>

      <button
        style={isEditing ? saveButtonStyle : editButtonStyle}
        onClick={() => onEditModeChange(!editMode)}
        title={isEditing ? 'Kaydet' : 'Düzenle'}
      >
        {isEditing ? 'Kaydet' : 'Düzenle'}
      </button>

      <button
        style={deleteButtonStyle}
        onClick={() => onDeleteModeChange(!deleteMode)}
        title="Silme Modu"
      >
        🗑️
      </button>

      <button
        style={menuButtonStyle}
        onClick={onMenuToggle}
        title="Veri Listesi"
      >
        ☰
      </button>
    </div>
  );
};

export default Toolbar;
