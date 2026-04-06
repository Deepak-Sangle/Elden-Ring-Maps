"use client";

import { AnimatePresence, motion } from "framer-motion";
import * as idb from "idb-keyval";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Map,
  UploadCloud,
} from "lucide-react";
import { useEffect, useState } from "react";
import "./globals.css";

interface ExtractedData {
  playerName: string;
  inventory: {
    name: string;
    id: number | null;
    category?: string;
    group?: string;
    imageUrl?: string | null;
  }[];
}

export default function Home() {
  const [saveData, setSaveData] = useState<ExtractedData | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {},
  );
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [hoveredImage, setHoveredImage] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent) => {
    if (hoveredImage) {
      setMousePos({ x: e.clientX, y: e.clientY });
    }
  };

  useEffect(() => {
    // Check if user already has data in indexdb
    idb.get<ExtractedData>("eldenRingSave").then((data) => {
      if (data) {
        setSaveData(data);
      }
    });
  }, []);

  const processFile = async (file: File) => {
    setIsProcessing(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      // Can add slot index selection in future, currently defaults to active slot 0

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to process save file");
      }

      const data = await response.json();

      const parsedData: ExtractedData = {
        playerName: data.playerName || "Tarnished",
        inventory: data.inventory || [],
      };

      setSaveData(parsedData);
      await idb.set("eldenRingSave", parsedData);
    } catch (error) {
      console.error(error);
      alert(
        "Error reading save file. Ensure it is a valid Elden Ring .sl2 file.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const resetData = async () => {
    await idb.del("eldenRingSave");
    setSaveData(null);
    setExpandedGroups({});
    setExpandedCats({});
  };

  const groupedInventory: Record<
    string,
    Record<
      string,
      {
        name: string;
        id: number | null;
        category?: string;
        group?: string;
        imageUrl?: string | null;
      }[]
    >
  > = {};
  if (saveData && saveData.inventory) {
    saveData.inventory.forEach((item) => {
      const mapGroup = item.group || "Equipment & Inventory";
      const cat = item.category || "Other";
      if (!groupedInventory[mapGroup]) {
        groupedInventory[mapGroup] = {};
      }
      if (!groupedInventory[mapGroup][cat]) {
        groupedInventory[mapGroup][cat] = [];
      }
      groupedInventory[mapGroup][cat].push(item);
    });
  }

  const toggleGroup = (group: string) => {
    setExpandedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const toggleCat = (cat: string) => {
    setExpandedCats((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        position: "relative",
      }}
      onMouseMove={handleMouseMove}
    >
      <AnimatePresence>
        {hoveredImage && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            style={{
              position: "fixed",
              top: mousePos.y + 15,
              left: mousePos.x + 15,
              zIndex: 9999,
              background: "rgba(15, 15, 15, 0.98)",
              padding: "0.5rem",
              borderRadius: "8px",
              border: "1px solid var(--primary)",
              boxShadow:
                "0 10px 30px rgba(0,0,0,0.8), 0 0 20px rgba(203,163,88,0.2)",
              pointerEvents: "none",
              width: "280px",
            }}
          >
            <img
              src={hoveredImage}
              alt="Item preview"
              style={{
                width: "100%",
                borderRadius: "4px",
                objectFit: "contain",
                border: "1px solid rgba(255,255,255,0.05)",
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            'url("https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=2000&auto=format&fit=crop")',
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.15,
          zIndex: -1,
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
        style={{ textAlign: "center", marginBottom: "4rem", zIndex: 10 }}
      >
        <h1
          className="brand-font gold-text"
          style={{
            fontSize: "3.5rem",
            marginBottom: "0.5rem",
            textShadow: "0 0 20px rgba(203, 163, 88, 0.3)",
          }}
        >
          The Lands Between Map
        </h1>
        <p
          style={{
            color: "var(--foreground)",
            opacity: 0.8,
            fontSize: "1.1rem",
            maxWidth: "600px",
            margin: "0 auto",
          }}
        >
          Upload your save file to extract your inventory. See what you have and
          uncover what remains hidden in the vast world.
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {!saveData ? (
          <motion.div
            key="upload"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }}
            transition={{ duration: 0.5 }}
            className="er-glass-panel"
            style={{ width: "100%", maxWidth: "600px", textAlign: "center" }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div
              style={{
                border: `2px dashed ${isDragging ? "var(--primary)" : "var(--border)"}`,
                padding: "3rem 2rem",
                borderRadius: "8px",
                transition: "all 0.3s ease",
                backgroundColor: isDragging
                  ? "rgba(203, 163, 88, 0.05)"
                  : "transparent",
                cursor: "pointer",
              }}
              onClick={() => document.getElementById("file-upload")?.click()}
            >
              <input
                id="file-upload"
                type="file"
                style={{ display: "none" }}
                onChange={(e) =>
                  e.target.files && processFile(e.target.files[0])
                }
                accept=".sl2"
              />

              {isProcessing ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "1rem",
                  }}
                >
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      border: "3px solid var(--border)",
                      borderTopColor: "var(--primary)",
                      borderRadius: "50%",
                      animation: "spin 1s linear infinite",
                    }}
                  />
                  <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
                  <p className="brand-font" style={{ color: "var(--primary)" }}>
                    Deciphering Runes...
                  </p>
                </motion.div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "1rem",
                  }}
                >
                  <UploadCloud
                    size={48}
                    color={isDragging ? "var(--primary)" : "var(--foreground)"}
                    style={{ opacity: isDragging ? 1 : 0.5 }}
                  />
                  <h3
                    className="brand-font"
                    style={{
                      fontSize: "1.5rem",
                      color: isDragging
                        ? "var(--primary)"
                        : "var(--foreground)",
                    }}
                  >
                    {isDragging
                      ? "Release to Offer Save"
                      : "Drop Save File Here"}
                  </h3>
                  <p style={{ opacity: 0.6, fontSize: "0.9rem" }}>
                    or click to browse (.sl2 files)
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            style={{
              width: "100%",
              maxWidth: "1000px",
              display: "flex",
              flexDirection: "column",
              gap: "2rem",
            }}
          >
            <div
              className="er-glass-panel"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h2
                  className="brand-font gold-text"
                  style={{ fontSize: "2rem" }}
                >
                  {saveData.playerName}
                </h2>
                <p style={{ opacity: 0.7 }}>Tarnished</p>
              </div>
              <button
                onClick={resetData}
                style={{
                  background: "transparent",
                  color: "var(--foreground)",
                  opacity: 0.6,
                  border: "none",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                Offer another save
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "3rem",
              }}
            >
              <div
                className="er-glass-panel"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "1rem",
                  width: "100%",
                }}
              >
                <h3
                  className="brand-font"
                  style={{
                    borderBottom: "1px solid var(--border)",
                    paddingBottom: "0.5rem",
                  }}
                >
                  Inventory Extracted
                </h3>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "1rem",
                  }}
                >
                  {Object.entries(groupedInventory).map(
                    ([groupName, categories]) => {
                      const groupItemCount = Object.values(categories).reduce(
                        (acc, curr) => acc + curr.length,
                        0,
                      );
                      return (
                        <div
                          key={groupName}
                          style={{
                            border: "1px solid var(--border)",
                            borderRadius: "6px",
                            overflow: "hidden",
                            background: "rgba(0,0,0,0.2)",
                          }}
                        >
                          <button
                            onClick={() => toggleGroup(groupName)}
                            style={{
                              width: "100%",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              padding: "1rem 1.25rem",
                              background: expandedGroups[groupName]
                                ? "rgba(203, 163, 88, 0.15)"
                                : "rgba(0,0,0,0.4)",
                              border: "none",
                              color: "var(--primary)",
                              cursor: "pointer",
                              fontFamily: "'Cinzel', serif",
                              textTransform: "uppercase",
                              letterSpacing: "0.05em",
                              transition: "background 0.2s",
                            }}
                          >
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: "1.2rem",
                              }}
                            >
                              {groupName}
                            </span>
                            <span
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "0.5rem",
                                color: "var(--foreground)",
                              }}
                            >
                              <span
                                style={{
                                  opacity: 0.6,
                                  fontSize: "0.9rem",
                                  fontFamily: "'Inter', sans-serif",
                                  textTransform: "none",
                                }}
                              >
                                {groupItemCount} Items
                              </span>
                              {expandedGroups[groupName] ? (
                                <ChevronUp size={20} color="var(--primary)" />
                              ) : (
                                <ChevronDown size={20} />
                              )}
                            </span>
                          </button>

                          <AnimatePresence>
                            {expandedGroups[groupName] && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                              >
                                <div
                                  style={{
                                    padding: "1rem",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "0.5rem",
                                  }}
                                >
                                  {Object.entries(categories).map(
                                    ([catName, items]) => {
                                      const categoryKey = `${groupName}-${catName}`;
                                      return (
                                        <div
                                          key={categoryKey}
                                          style={{
                                            border:
                                              "1px solid rgba(255,255,255,0.05)",
                                            borderRadius: "6px",
                                            overflow: "hidden",
                                          }}
                                        >
                                          <button
                                            onClick={() =>
                                              toggleCat(categoryKey)
                                            }
                                            style={{
                                              width: "100%",
                                              display: "flex",
                                              justifyContent: "space-between",
                                              alignItems: "center",
                                              padding: "0.75rem 1rem",
                                              background: expandedCats[
                                                categoryKey
                                              ]
                                                ? "rgba(255,255,255,0.05)"
                                                : "transparent",
                                              border: "none",
                                              color: "var(--foreground)",
                                              cursor: "pointer",
                                              fontFamily: "'Inter', sans-serif",
                                              transition: "background 0.2s",
                                            }}
                                          >
                                            <span
                                              style={{
                                                fontWeight: 600,
                                                fontSize: "0.95rem",
                                              }}
                                            >
                                              {catName}
                                            </span>
                                            <span
                                              style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: "0.5rem",
                                                opacity: 0.8,
                                              }}
                                            >
                                              <span
                                                style={{ fontSize: "0.85rem" }}
                                              >
                                                {items.length} Items
                                              </span>
                                              {expandedCats[categoryKey] ? (
                                                <ChevronUp size={16} />
                                              ) : (
                                                <ChevronDown size={16} />
                                              )}
                                            </span>
                                          </button>

                                          <AnimatePresence>
                                            {expandedCats[categoryKey] && (
                                              <motion.div
                                                initial={{
                                                  height: 0,
                                                  opacity: 0,
                                                }}
                                                animate={{
                                                  height: "auto",
                                                  opacity: 1,
                                                }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={{ duration: 0.2 }}
                                              >
                                                <ul
                                                  style={{
                                                    listStyle: "none",
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    gap: "0.5rem",
                                                    padding: "0.75rem 1rem",
                                                    margin: 0,
                                                  }}
                                                >
                                                  {items.map((item, i) => (
                                                    <li
                                                      key={i}
                                                      className="inventory-item"
                                                      onMouseEnter={(e) => {
                                                        if (item.imageUrl) {
                                                          setHoveredImage(
                                                            item.imageUrl,
                                                          );
                                                          setMousePos({
                                                            x: e.clientX,
                                                            y: e.clientY,
                                                          });
                                                        }
                                                      }}
                                                      onMouseLeave={() =>
                                                        setHoveredImage(null)
                                                      }
                                                      style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: "0.5rem",
                                                        fontSize: "0.9rem",
                                                        padding:
                                                          "0.3rem 0.5rem",
                                                        borderRadius: "4px",
                                                        cursor: "default",
                                                      }}
                                                    >
                                                      <CheckCircle2
                                                        size={14}
                                                        color="var(--primary)"
                                                      />
                                                      <span>{item.name}</span>
                                                    </li>
                                                  ))}
                                                </ul>
                                              </motion.div>
                                            )}
                                          </AnimatePresence>
                                        </div>
                                      );
                                    },
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    },
                  )}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  padding: "2rem",
                }}
              >
                <h3
                  className="brand-font"
                  style={{
                    fontSize: "2rem",
                    marginBottom: "1rem",
                    color: "var(--foreground)",
                  }}
                >
                  Interactive Map Ready
                </h3>
                <p
                  style={{
                    opacity: 0.8,
                    maxWidth: "500px",
                    marginBottom: "2rem",
                    fontSize: "1.1rem",
                    lineHeight: "1.6",
                  }}
                >
                  Your extracted items have been securely indexed. Ready to
                  track your progression across the Lands Between?
                </p>
                <button
                  className="er-btn"
                  style={{
                    fontSize: "1.4rem",
                    padding: "1rem 3rem",
                    background: "rgba(203, 163, 88, 0.15)",
                    borderWidth: "2px",
                    display: "flex",
                    alignItems: "center",
                    gap: "1rem",
                    boxShadow: "0 0 30px rgba(203, 163, 88, 0.2)",
                  }}
                >
                  <Map size={28} />
                  Proceed to the Map
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
