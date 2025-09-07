import React, { useState, useRef } from 'react';
import MapComponent from './components/MapComponent';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import Modal from './components/Modal';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import InfoModal from './components/InfoModal';
import Toaster from './components/Toaster';
import { pointService } from './services/api';

function App() {
  const [drawMode, setDrawMode] = useState(null);
  const [deleteMode, setDeleteMode] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [moveMode, setMoveMode] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [selectedFeatureForDelete, setSelectedFeatureForDelete] =
    useState(null);
  const [selectedFeatureForInfo, setSelectedFeatureForInfo] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mapRef = useRef();

  const handleDrawModeChange = (mode) => {
    setDrawMode(mode);
    setDeleteMode(false);
    setEditMode(false);
    setMoveMode(false);
    setIsEditing(false);

    // Reset cursor butonuna basıldığında (mode === null) verileri yenile ve geçici WKT'i temizle
    if (mode === null && mapRef.current) {
      if (mapRef.current.reloadPoints) {
        mapRef.current.reloadPoints();
      }
      if (mapRef.current.clearTempWKT) {
        mapRef.current.clearTempWKT();
      }
    }
  };

  const handleDeleteModeChange = (isDeleteMode) => {
    setDeleteMode(isDeleteMode);
    setDrawMode(null);
    setEditMode(false);
    setMoveMode(false);
    setIsEditing(false);
  };

  const handleEditModeChange = (isEditMode) => {
    if (isEditing) {
      // Kaydet işlemi
      if (mapRef.current && mapRef.current.saveEditing) {
        mapRef.current.saveEditing();
      }
      setIsEditing(false);
      setEditMode(false);
    } else {
      // Düzenleme modunu aktif et
      setEditMode(isEditMode);
      setDrawMode(null);
      setDeleteMode(false);
      setMoveMode(false);
      if (isEditMode && mapRef.current && mapRef.current.startEditing) {
        mapRef.current.startEditing();
        setIsEditing(true);
      }
    }
  };

  const handleDrawEnd = (coordinates, geometryType) => {
    setModalData({ coordinates, geometryType });
    setModalOpen(true);
  };

  const handleFeatureClick = (feature) => {
    if (deleteMode) {
      setSelectedFeatureForDelete({
        id: feature.get('id'),
        name: feature.get('name'),
        geometryType: feature.getGeometry().getType(),
      });
      setDeleteModalOpen(true);
    } else if (!drawMode && !editMode && !moveMode) {
      setSelectedFeatureForInfo({
        id: feature.get('id'),
        name: feature.get('name'),
        wkt: feature.get('wkt'),
      });
      setInfoModalOpen(true);
    }
  };

  const handleSidebarDelete = (point) => {
    setSelectedFeatureForDelete({
      id: point.id,
      name: point.name,
      geometryType: point.wkt?.startsWith('POINT')
        ? 'Point'
        : point.wkt?.startsWith('LINESTRING')
        ? 'LineString'
        : 'Polygon',
    });
    setDeleteModalOpen(true);
    setSidebarOpen(false);
  };

  const handleDeleteConfirm = async () => {
    if (selectedFeatureForDelete) {
      try {
        const response = await pointService.delete(selectedFeatureForDelete.id);

        if (response.data.success) {
          window.toaster?.success('Başarıyla silindi!');
          if (mapRef.current && mapRef.current.reloadPoints) {
            mapRef.current.reloadPoints();
          }
        } else {
          window.toaster?.error('Silme işlemi başarısız!');
        }
      } catch (error) {
        console.error('Delete error:', error);
        window.toaster?.error('Silme sırasında hata oluştu!');
      }
    }

    setDeleteModalOpen(false);
    setSelectedFeatureForDelete(null);
    setDeleteMode(false);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setModalData(null);
    setDrawMode(null);

    if (mapRef.current && mapRef.current.clearDrawings) {
      mapRef.current.clearDrawings();
    }

    if (mapRef.current && mapRef.current.reloadPoints) {
      mapRef.current.reloadPoints();
    }

    // Modal kapandığında geçici WKT'i de temizle
    if (mapRef.current && mapRef.current.clearTempWKT) {
      mapRef.current.clearTempWKT();
    }
  };

  const handleMenuToggle = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleViewGeometry = (point) => {
    if (mapRef.current) {
      if (point.id && mapRef.current.zoomToGeometry) {
        // Kayıtlı nokta - normal zoom
        mapRef.current.zoomToGeometry(point.wkt);
      } else if (mapRef.current.showTempWKT) {
        // Geçici WKT gösterimi
        mapRef.current.showTempWKT(point.wkt);
      }
    }
    setSidebarOpen(false);
  };

  const handleInfoUpdate = () => {
    if (mapRef.current && mapRef.current.reloadPoints) {
      mapRef.current.reloadPoints();
    }
  };

  const handleMoveFeature = (feature) => {
    setMoveMode(true);
    setDrawMode(null);
    setDeleteMode(false);
    setEditMode(false);
    if (mapRef.current && mapRef.current.startMoving) {
      mapRef.current.startMoving(feature);
    }
  };

  return (
    <div style={{ height: '100vh', position: 'relative' }}>
      <Toolbar
        drawMode={drawMode}
        onDrawModeChange={handleDrawModeChange}
        onMenuToggle={handleMenuToggle}
        sidebarOpen={sidebarOpen}
        deleteMode={deleteMode}
        onDeleteModeChange={handleDeleteModeChange}
        editMode={editMode}
        onEditModeChange={handleEditModeChange}
        isEditing={isEditing}
      />

      <MapComponent
        ref={mapRef}
        drawMode={drawMode}
        deleteMode={deleteMode}
        editMode={editMode}
        moveMode={moveMode}
        onDrawEnd={handleDrawEnd}
        onFeatureClick={handleFeatureClick}
        onEditComplete={() => {
          setIsEditing(false);
          setEditMode(false);
        }}
        onMoveComplete={() => {
          setMoveMode(false);
        }}
      />

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onViewGeometry={handleViewGeometry}
        onDeleteClick={handleSidebarDelete}
      />

      <Modal
        open={modalOpen}
        onClose={handleModalClose}
        data={modalData}
        onSaved={() => {
          if (mapRef.current && mapRef.current.reloadPoints) {
            mapRef.current.reloadPoints();
          }
        }}
      />

      <DeleteConfirmModal
        open={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setSelectedFeatureForDelete(null);
        }}
        onConfirm={handleDeleteConfirm}
        selectedFeature={selectedFeatureForDelete}
      />

      <InfoModal
        open={infoModalOpen}
        onClose={() => {
          setInfoModalOpen(false);
          setSelectedFeatureForInfo(null);
        }}
        feature={selectedFeatureForInfo}
        onUpdate={handleInfoUpdate}
        onMoveFeature={handleMoveFeature}
      />

      <Toaster />
    </div>
  );
}

export default App;
