import React, { useEffect, useRef, useCallback } from 'react';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import OSM from 'ol/source/OSM';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { Draw, Modify, Translate, Select } from 'ol/interaction';
import { Collection } from 'ol';
import { Style, Fill, Stroke, Circle } from 'ol/style';
import { fromLonLat, toLonLat } from 'ol/proj';
import { WKT as WKTFormat } from 'ol/format';
import { click } from 'ol/events/condition';
import { pointService } from '../services/api';

const MapComponent = React.forwardRef(
  (
    {
      drawMode,
      deleteMode,
      editMode,
      moveMode,
      onDrawEnd,
      onFeatureClick,
      onEditComplete,
      onMoveComplete,
    },
    ref
  ) => {
    const mapRef = useRef(null);
    const mapInstance = useRef(null);
    const drawInteraction = useRef(null);
    const modifyInteraction = useRef(null);
    const translateInteraction = useRef(null);
    const selectInteraction = useRef(null);
    const vectorSource = useRef(null);
    const dataVectorSource = useRef(null);
    const tempVectorSource = useRef(null);
    const isMapInitialized = useRef(false);
    const editingFeatures = useRef([]);
    const movingFeature = useRef(null);
    const tempFeature = useRef(null);

    const loadAllPoints = useCallback(async () => {
      try {
        const response = await pointService.getAll();
        if (response.data.success && dataVectorSource.current) {
          dataVectorSource.current.clear();

          const format = new WKTFormat();
          response.data.data.forEach((point) => {
            try {
              const feature = format.readFeature(point.wkt, {
                dataProjection: 'EPSG:4326',
                featureProjection: 'EPSG:3857',
              });

              feature.setProperties({
                id: point.id,
                name: point.name,
                wkt: point.wkt,
              });

              dataVectorSource.current.addFeature(feature);
            } catch (error) {
              console.error('Error parsing WKT:', error);
            }
          });
        }
      } catch (error) {
        console.error('Error loading points:', error);
      }
    }, []);

    // Keyboard event handler
    useEffect(() => {
      const handleKeyDown = (event) => {
        // ESC tuşu - işlemi iptal et
        if (event.key === 'Escape') {
          if (drawInteraction.current) {
            // Çizim işlemini iptal et
            drawInteraction.current.abortDrawing();

            // Temp katmanındaki özellikleri temizle
            if (tempVectorSource.current) {
              tempVectorSource.current.clear();
              tempFeature.current = null;
            }

            // Vector source'taki çizim özelliklerini temizle
            if (vectorSource.current) {
              vectorSource.current.clear();
            }

            console.log('Çizim işlemi iptal edildi');
          }

          // Point mode için temp feature'ı temizle
          if (drawMode === 'Point' && tempVectorSource.current) {
            tempVectorSource.current.clear();
            tempFeature.current = null;
          }
        }

        // Backspace tuşu - son noktayı kaldır (sadece LineString ve Polygon için)
        if (event.key === 'Backspace') {
          if (
            drawInteraction.current &&
            (drawMode === 'LineString' || drawMode === 'Polygon')
          ) {
            // OpenLayers Draw interaction'ın removeLastPoint metodunu kullan
            drawInteraction.current.removeLastPoint();
            console.log('Son nokta kaldırıldı');
          }
        }
      };

      // Event listener'ı ekle
      document.addEventListener('keydown', handleKeyDown);

      // Cleanup
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
      };
    }, [drawMode]); // drawMode değiştiğinde yeniden bağla

    useEffect(() => {
      const mapElement = mapRef.current;

      if (!mapElement || isMapInitialized.current) {
        return;
      }

      try {
        vectorSource.current = new VectorSource();
        const drawLayer = new VectorLayer({
          source: vectorSource.current,
          style: new Style({
            fill: new Fill({ color: 'rgba(255, 255, 255, 0.2)' }),
            stroke: new Stroke({ color: '#ffcc33', width: 2 }),
            image: new Circle({
              radius: 7,
              fill: new Fill({ color: '#ffcc33' }),
            }),
          }),
        });

        dataVectorSource.current = new VectorSource();
        const dataLayer = new VectorLayer({
          source: dataVectorSource.current,
          style: (feature) => {
            const geometryType = feature.getGeometry().getType();
            const isEditing = editingFeatures.current.includes(feature);
            const isMoving = movingFeature.current === feature;

            if (geometryType === 'Point') {
              return new Style({
                image: new Circle({
                  radius: isEditing || isMoving ? 8 : 5,
                  fill: new Fill({
                    color: isEditing
                      ? '#ffc107'
                      : isMoving
                      ? '#17a2b8'
                      : '#ff0000',
                  }),
                  stroke: new Stroke({
                    color: '#ffffff',
                    width: isEditing || isMoving ? 3 : 2,
                  }),
                }),
              });
            } else if (geometryType === 'LineString') {
              return new Style({
                stroke: new Stroke({
                  color: isEditing
                    ? '#ffc107'
                    : isMoving
                    ? '#17a2b8'
                    : '#0000ff',
                  width: isEditing || isMoving ? 4 : 3,
                }),
              });
            } else if (geometryType === 'Polygon') {
              return new Style({
                fill: new Fill({
                  color: isEditing
                    ? 'rgba(255, 193, 7, 0.3)'
                    : isMoving
                    ? 'rgba(23, 162, 184, 0.3)'
                    : 'rgba(0, 255, 0, 0.3)',
                }),
                stroke: new Stroke({
                  color: isEditing
                    ? '#ffc107'
                    : isMoving
                    ? '#17a2b8'
                    : '#00ff00',
                  width: isEditing || isMoving ? 3 : 2,
                }),
              });
            }
          },
        });

        tempVectorSource.current = new VectorSource();
        const tempLayer = new VectorLayer({
          source: tempVectorSource.current,
          style: (feature) => {
            const geometryType = feature.getGeometry().getType();

            if (geometryType === 'Point') {
              return new Style({
                image: new Circle({
                  radius: 7,
                  fill: new Fill({ color: '#ff00ff' }),
                  stroke: new Stroke({ color: '#ffffff', width: 3 }),
                }),
              });
            } else if (geometryType === 'LineString') {
              return new Style({
                stroke: new Stroke({ color: '#ff00ff', width: 4 }),
              });
            } else if (geometryType === 'Polygon') {
              return new Style({
                fill: new Fill({ color: 'rgba(255, 0, 255, 0.3)' }),
                stroke: new Stroke({ color: '#ff00ff', width: 3 }),
              });
            }
          },
        });

        mapInstance.current = new Map({
          target: mapElement,
          layers: [
            new TileLayer({ source: new OSM() }),
            dataLayer,
            tempLayer,
            drawLayer,
          ],
          view: new View({
            center: fromLonLat([35.2433, 38.9637]),
            zoom: 6,
          }),
        });

        isMapInitialized.current = true;
        loadAllPoints();

        setTimeout(() => {
          if (mapInstance.current) {
            mapInstance.current.updateSize();
          }
        }, 100);
      } catch (error) {
        console.error('MapComponent: Error creating map:', error);
      }

      return () => {
        [
          drawInteraction,
          modifyInteraction,
          translateInteraction,
          selectInteraction,
        ].forEach((interaction) => {
          if (interaction.current && mapInstance.current) {
            try {
              mapInstance.current.removeInteraction(interaction.current);
            } catch (e) {
              console.warn('Error removing interaction:', e);
            }
            interaction.current = null;
          }
        });

        if (mapInstance.current && mapElement && !mapElement.parentNode) {
          try {
            mapInstance.current.setTarget(null);
            mapInstance.current = null;
            isMapInitialized.current = false;
            vectorSource.current = null;
            dataVectorSource.current = null;
            tempVectorSource.current = null;
            editingFeatures.current = [];
            movingFeature.current = null;
            tempFeature.current = null;
          } catch (e) {
            console.warn('Error destroying map:', e);
          }
        }
      };
    }, [loadAllPoints]);

    useEffect(() => {
      if (!mapInstance.current || !isMapInitialized.current) {
        return;
      }

      const handleMapClick = (evt) => {
        if (drawMode === 'Point') {
          const coordinate = evt.coordinate;
          const lonLat = toLonLat(coordinate);
          onDrawEnd([lonLat[0], lonLat[1]], 'Point');
          return;
        }

        if (moveMode) {
          if (!movingFeature.current) {
            let clickedFeature = null;
            mapInstance.current.forEachFeatureAtPixel(evt.pixel, (feature) => {
              if (feature.get('id')) {
                clickedFeature = feature;
                return true;
              }
            });

            if (clickedFeature) {
              movingFeature.current = clickedFeature;
              dataVectorSource.current.changed();
              return;
            }
          }
          return;
        }

        if (tempFeature.current) {
          mapInstance.current.forEachFeatureAtPixel(evt.pixel, (feature) => {
            if (feature === tempFeature.current) {
              const geometry = feature.getGeometry();
              const coordinates = geometry.getCoordinates();
              let processedCoords;
              let geometryType = geometry.getType();

              if (geometryType === 'Point') {
                const lonLat = toLonLat(coordinates);
                processedCoords = [lonLat[0], lonLat[1]];
              } else if (geometryType === 'LineString') {
                processedCoords = coordinates.map((coord) => toLonLat(coord));
              } else if (geometryType === 'Polygon') {
                processedCoords = [
                  coordinates[0].map((coord) => toLonLat(coord)),
                ];
              }

              if (onDrawEnd) {
                onDrawEnd(processedCoords, geometryType);
              }
              return true;
            }
          });
        }

        if (onFeatureClick) {
          let clickedFeature = null;
          mapInstance.current.forEachFeatureAtPixel(evt.pixel, (feature) => {
            if (feature.get('id')) {
              clickedFeature = feature;
              return true;
            }
          });

          if (clickedFeature) {
            onFeatureClick(clickedFeature);
          }
        }
      };

      mapInstance.current.on('singleclick', handleMapClick);

      return () => {
        if (mapInstance.current) {
          mapInstance.current.un('singleclick', handleMapClick);
        }
      };
    }, [
      drawMode,
      deleteMode,
      editMode,
      moveMode,
      onDrawEnd,
      onFeatureClick,
      onMoveComplete,
      loadAllPoints,
    ]);

    useEffect(() => {
      if (!mapInstance.current || !isMapInitialized.current) {
        return;
      }

      if (drawInteraction.current) {
        try {
          mapInstance.current.removeInteraction(drawInteraction.current);
          if (vectorSource.current) {
            vectorSource.current.clear();
          }
        } catch (e) {
          console.warn('Error removing draw interaction:', e);
        }
        drawInteraction.current = null;
      }

      if (drawMode && drawMode !== 'Point' && vectorSource.current) {
        try {
          drawInteraction.current = new Draw({
            source: vectorSource.current,
            type: drawMode,
          });

          drawInteraction.current.on('drawend', (event) => {
            const feature = event.feature;
            const geometry = feature.getGeometry();
            const coordinates = geometry.getCoordinates();

            let processedCoords;

            if (drawMode === 'LineString') {
              processedCoords = coordinates.map((coord) => toLonLat(coord));
            } else if (drawMode === 'Polygon') {
              processedCoords = [
                coordinates[0].map((coord) => toLonLat(coord)),
              ];
            }

            if (onDrawEnd) {
              onDrawEnd(processedCoords, drawMode);
            }

            setTimeout(() => {
              if (
                vectorSource.current &&
                vectorSource.current.hasFeature(feature)
              ) {
                vectorSource.current.removeFeature(feature);
              }
            }, 100);
          });

          mapInstance.current.addInteraction(drawInteraction.current);
        } catch (error) {
          console.error('Error setting up draw interaction:', error);
        }
      } else {
        if (vectorSource.current) {
          vectorSource.current.clear();
        }
      }
    }, [drawMode, onDrawEnd]);

    useEffect(() => {
      if (!mapInstance.current || !isMapInitialized.current) {
        return;
      }

      [modifyInteraction, selectInteraction].forEach((interaction) => {
        if (interaction.current) {
          try {
            mapInstance.current.removeInteraction(interaction.current);
          } catch (e) {
            console.warn('Error removing edit interaction:', e);
          }
          interaction.current = null;
        }
      });

      if (editMode && dataVectorSource.current) {
        try {
          selectInteraction.current = new Select({
            condition: click,
            layers: [
              mapInstance.current
                .getLayers()
                .getArray()
                .find(
                  (layer) => layer.getSource() === dataVectorSource.current
                ),
            ],
            style: (feature) => {
              const geometryType = feature.getGeometry().getType();

              if (geometryType === 'Point') {
                return new Style({
                  image: new Circle({
                    radius: 8,
                    fill: new Fill({ color: '#ffc107' }),
                    stroke: new Stroke({ color: '#ffffff', width: 3 }),
                  }),
                });
              } else if (geometryType === 'LineString') {
                return new Style({
                  stroke: new Stroke({ color: '#ffc107', width: 4 }),
                });
              } else if (geometryType === 'Polygon') {
                return new Style({
                  fill: new Fill({ color: 'rgba(255, 193, 7, 0.3)' }),
                  stroke: new Stroke({ color: '#ffc107', width: 3 }),
                });
              }
            },
          });

          modifyInteraction.current = new Modify({
            features: selectInteraction.current.getFeatures(),
          });

          selectInteraction.current.on('select', (e) => {
            editingFeatures.current = e.target.getFeatures().getArray();
            dataVectorSource.current.changed();
          });

          mapInstance.current.addInteraction(selectInteraction.current);
          mapInstance.current.addInteraction(modifyInteraction.current);
        } catch (error) {
          console.error('Error setting up edit interactions:', error);
        }
      } else {
        editingFeatures.current = [];
        if (dataVectorSource.current) {
          dataVectorSource.current.changed();
        }
      }
    }, [editMode]);

    useEffect(() => {
      if (!mapInstance.current || !isMapInitialized.current) {
        return;
      }

      if (translateInteraction.current) {
        try {
          mapInstance.current.removeInteraction(translateInteraction.current);
        } catch (e) {
          console.warn('Error removing translate interaction:', e);
        }
        translateInteraction.current = null;
      }

      if (moveMode && movingFeature.current) {
        try {
          translateInteraction.current = new Translate({
            features: new Collection([movingFeature.current]),
          });

          translateInteraction.current.on('translateend', async (e) => {
            const feature = e.features.getArray()[0];
            const geometry = feature.getGeometry();

            try {
              const format = new WKTFormat();
              const wkt = format.writeGeometry(geometry, {
                featureProjection: 'EPSG:3857',
                dataProjection: 'EPSG:4326',
              });

              const response = await pointService.update(feature.get('id'), {
                name: feature.get('name'),
                wkt: wkt,
              });

              if (response.data.success) {
                feature.set('wkt', wkt);
                window.toaster?.success('Konum başarıyla güncellendi!');
                movingFeature.current = null;
                if (onMoveComplete) {
                  onMoveComplete();
                }
              } else {
                window.toaster?.error(
                  'Güncelleme hatası: ' + response.data.message
                );
                loadAllPoints();
              }
            } catch (error) {
              console.error('Move update error:', error);
              window.toaster?.error('Konum güncellenirken hata oluştu!');
              loadAllPoints();
            }

            dataVectorSource.current.changed();
          });

          mapInstance.current.addInteraction(translateInteraction.current);
        } catch (error) {
          console.error('Error setting up translate interaction:', error);
        }
      } else if (!moveMode) {
        movingFeature.current = null;
        if (dataVectorSource.current) {
          dataVectorSource.current.changed();
        }
      }
    }, [moveMode, onMoveComplete, loadAllPoints]);

    React.useImperativeHandle(
      ref,
      () => ({
        zoomToGeometry: (wkt) => {
          if (!mapInstance.current || !wkt) return;

          try {
            const format = new WKTFormat();
            const feature = format.readFeature(wkt, {
              dataProjection: 'EPSG:4326',
              featureProjection: 'EPSG:3857',
            });

            const geometry = feature.getGeometry();
            const extent = geometry.getExtent();

            mapInstance.current.getView().fit(extent, {
              padding: [50, 50, 50, 50],
              maxZoom: 15,
              duration: 1000,
            });
          } catch (error) {
            console.error('Error zooming to geometry:', error);
          }
        },

        showTempWKT: (wkt) => {
          if (!mapInstance.current || !tempVectorSource.current || !wkt) return;

          try {
            tempVectorSource.current.clear();
            tempFeature.current = null;

            const format = new WKTFormat();
            const feature = format.readFeature(wkt, {
              dataProjection: 'EPSG:4326',
              featureProjection: 'EPSG:3857',
            });

            feature.setProperties({
              isTemp: true,
              wkt: wkt,
            });

            tempVectorSource.current.addFeature(feature);
            tempFeature.current = feature;

            const geometry = feature.getGeometry();
            const extent = geometry.getExtent();

            mapInstance.current.getView().fit(extent, {
              padding: [50, 50, 50, 50],
              maxZoom: 15,
              duration: 1000,
            });
          } catch (error) {
            console.error('Error showing temp WKT:', error);
          }
        },

        clearTempWKT: () => {
          if (tempVectorSource.current) {
            tempVectorSource.current.clear();
            tempFeature.current = null;
          }
        },

        reloadPoints: loadAllPoints,

        clearDrawings: () => {
          if (vectorSource.current) {
            vectorSource.current.clear();
          }
        },

        startEditing: () => {
          console.log('Edit mode started');
        },

        saveEditing: async () => {
          if (editingFeatures.current.length === 0) {
            if (onEditComplete) {
              onEditComplete();
            }
            return;
          }

          try {
            const format = new WKTFormat();
            const updatePromises = [];
            const featureCount = editingFeatures.current.length;

            for (const feature of editingFeatures.current) {
              const geometry = feature.getGeometry();
              const wkt = format.writeGeometry(geometry, {
                featureProjection: 'EPSG:3857',
                dataProjection: 'EPSG:4326',
              });

              const updatePromise = pointService.update(feature.get('id'), {
                name: feature.get('name'),
                wkt: wkt,
              });

              updatePromises.push(updatePromise);
              feature.set('wkt', wkt);
            }

            await Promise.all(updatePromises);

            const message =
              featureCount === 1
                ? 'Öğe başarıyla güncellendi!'
                : `${featureCount} öğe başarıyla güncellendi!`;
            window.toaster?.success(message);

            editingFeatures.current = [];
            if (selectInteraction.current) {
              selectInteraction.current.getFeatures().clear();
            }

            if (onEditComplete) {
              onEditComplete();
            }

            if (dataVectorSource.current) {
              dataVectorSource.current.changed();
            }
          } catch (error) {
            console.error('Save editing error:', error);
            window.toaster?.error('Düzenlemeler kaydedilirken hata oluştu!');
          }
        },

        startMoving: (feature) => {
          const mapFeature = dataVectorSource.current
            .getFeatures()
            .find((f) => f.get('id') === feature.id);

          if (mapFeature) {
            movingFeature.current = mapFeature;

            if (dataVectorSource.current) {
              dataVectorSource.current.changed();
            }

            if (translateInteraction.current) {
              mapInstance.current.removeInteraction(
                translateInteraction.current
              );
            }

            try {
              translateInteraction.current = new Translate({
                features: new Collection([mapFeature]),
              });

              translateInteraction.current.on('translateend', async (e) => {
                const movedFeature = e.features.getArray()[0];
                const geometry = movedFeature.getGeometry();

                try {
                  const format = new WKTFormat();
                  const wkt = format.writeGeometry(geometry, {
                    featureProjection: 'EPSG:3857',
                    dataProjection: 'EPSG:4326',
                  });

                  const response = await pointService.update(
                    movedFeature.get('id'),
                    {
                      name: movedFeature.get('name'),
                      wkt: wkt,
                    }
                  );

                  if (response.data.success) {
                    movedFeature.set('wkt', wkt);
                    window.toaster?.success('Konum başarıyla güncellendi!');
                    movingFeature.current = null;
                    if (onMoveComplete) {
                      onMoveComplete();
                    }
                  } else {
                    window.toaster?.error(
                      'Güncelleme hatası: ' + response.data.message
                    );
                    loadAllPoints();
                  }
                } catch (error) {
                  console.error('Move update error:', error);
                  window.toaster?.error('Konum güncellenirken hata oluştu!');
                  loadAllPoints();
                }

                dataVectorSource.current.changed();
              });

              mapInstance.current.addInteraction(translateInteraction.current);
            } catch (error) {
              console.error(
                'Error setting up translate interaction in startMoving:',
                error
              );
            }
          } else {
            console.error('Map feature not found for id:', feature.id);
          }
        },
      }),
      [loadAllPoints, onEditComplete, onMoveComplete]
    );

    useEffect(() => {
      if (mapRef.current) {
        if (deleteMode) {
          mapRef.current.style.cursor = 'not-allowed';
        } else if (drawMode) {
          mapRef.current.style.cursor = 'crosshair';
        } else if (editMode) {
          mapRef.current.style.cursor = 'pointer';
        } else if (moveMode) {
          mapRef.current.style.cursor = movingFeature.current ? 'move' : 'grab';
        } else {
          mapRef.current.style.cursor = 'default';
        }
      }
    }, [drawMode, deleteMode, editMode, moveMode]);

    useEffect(() => {
      const handleResize = () => {
        if (mapInstance.current && isMapInitialized.current) {
          setTimeout(() => {
            mapInstance.current.updateSize();
          }, 100);
        }
      };

      window.addEventListener('resize', handleResize);
      return () => {
        window.removeEventListener('resize', handleResize);
      };
    }, []);

    const mapStyle = {
      width: '100%',
      height: '100%',
      position: 'absolute',
      top: 0,
      left: 0,
      backgroundColor: '#f0f8ff',
    };

    return <div ref={mapRef} style={mapStyle} />;
  }
);

export default MapComponent;
