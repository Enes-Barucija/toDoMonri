import React, { useReducer, useEffect, useState } from "react";
import "./App.css";

const initialState = JSON.parse(localStorage.getItem("kanbanState")) || [];

const statuses = ["To Do", "Updated", "Lower Priority", "Finished"];
const progressOptions = [
  "testno",
  "pregled stranice",
  "ugovaranje/aktivacija parametara",
  "u produkciji",
];

function reducer(state, action) {
  switch (action.type) {
    case "addCard":
      return [
        ...state,
        { ...action.payload, id: Date.now(), comments: [], deleted: false },
      ];
    case "changeStatus":
      return state.map((card) =>
        card.id === action.id ? { ...card, status: action.status } : card
      );
    case "changeProgress":
      return state.map((card) =>
        card.id === action.id ? { ...card, progress: action.progress } : card
      );
    case "addComment":
      return state.map((card) =>
        card.id === action.id
          ? {
              ...card,
              comments: [
                { text: action.comment, time: Date.now() },
                ...card.comments,
              ],
            }
          : card
      );
    case "deleteCard":
      return state.map((card) =>
        card.id === action.id ? { ...card, deleted: true } : card
      );
    default:
      return state;
  }
}

export default function KanbanBoard() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [caseNumber, setCaseNumber] = useState("");
  const [merchantName, setMerchantName] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedComments, setExpandedComments] = useState({});
  const [viewDeleted, setViewDeleted] = useState(false);

  useEffect(() => {
    localStorage.setItem("kanbanState", JSON.stringify(state));
  }, [state]);

  const handleAddCard = () => {
    if (!caseNumber || !merchantName) return;
    dispatch({
      type: "addCard",
      payload: {
        caseNumber,
        merchantName,
        status: "To Do",
        progress: progressOptions[0],
      },
    });
    setCaseNumber("");
    setMerchantName("");
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kanban-cards.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedCards = JSON.parse(event.target.result);
        if (Array.isArray(importedCards)) {
          const withIds = importedCards.map((card) =>
            card.id ? card : { ...card, id: Date.now() + Math.random() }
          );
          localStorage.setItem("kanbanState", JSON.stringify(withIds));
          window.location.reload();
        } else {
          alert("Invalid file format.");
        }
      } catch (err) {
        alert("Failed to import. Make sure the file is valid.");
      }
    };
    reader.readAsText(file);
  };

  const filteredCards = state.filter(
    (card) =>
      card.caseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      card.merchantName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="kanban-container">
      <h1 className="kanban-title">To Do Monri</h1>

      <div className="export-import-controls">
        <button onClick={handleExport} className="export-button">
          Export Cards
        </button>
        <label className="import-label">
          Import Cards
          <input
            type="file"
            accept=".txt"
            onChange={handleImport}
            className="import-input"
          />
        </label>
      </div>

      <div className="kanban-inputs">
        <input
          type="text"
          placeholder="Case Number"
          className="input"
          value={caseNumber}
          onChange={(e) => setCaseNumber(e.target.value)}
        />
        <input
          type="text"
          placeholder="Merchant Name"
          className="input"
          value={merchantName}
          onChange={(e) => setMerchantName(e.target.value)}
        />
        <button
          className={`add-button ${
            caseNumber && merchantName ? "" : "disabled"
          }`}
          onClick={handleAddCard}
          disabled={!caseNumber || !merchantName}
        >
          Add Card
        </button>
        <input
          type="text"
          placeholder="Search..."
          className="search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {viewDeleted ? (
        <>
          <h2 className="deleted-title">Deleted Cards</h2>
          <button className="back-button" onClick={() => setViewDeleted(false)}>
            Back to Board
          </button>
          <div className="deleted-list">
            {state.filter((card) => card.deleted).length === 0 && (
              <p>No deleted cards.</p>
            )}
            {state
              .filter((card) => card.deleted)
              .map((card) => (
                <div key={card.id} className="deleted-card">
                  <div className="card-case">{card.caseNumber}</div>
                  <div className="card-merchant">{card.merchantName}</div>
                  <div className="card-status">{card.status}</div>
                  <div className="card-progress">{card.progress}</div>
                  <div className="comments-label">Comments:</div>
                  {card.comments.slice(0, 3).map((c, i) => (
                    <div key={i} className="comment-text">
                      • {c.text}
                    </div>
                  ))}
                </div>
              ))}
          </div>
        </>
      ) : (
        <>
          <div className="kanban-grid">
            {statuses.map((status) => (
              <div key={status} className="kanban-column">
                <h2 className="column-title">{status}</h2>
                {filteredCards
                  .filter((card) => card.status === status && !card.deleted)
                  .map((card) => (
                    <div key={card.id} className="kanban-card">
                      <button
                        className="delete-button"
                        title="Delete"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Are you sure you want to delete this card?"
                            )
                          ) {
                            dispatch({ type: "deleteCard", id: card.id });
                          }
                        }}
                      >
                        &times;
                      </button>
                      <div className="card-case">{card.caseNumber}</div>
                      <div className="card-merchant">{card.merchantName}</div>

                      <select
                        className="dropdown"
                        value={card.status}
                        onChange={(e) =>
                          dispatch({
                            type: "changeStatus",
                            id: card.id,
                            status: e.target.value,
                          })
                        }
                      >
                        {statuses.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>

                      <select
                        className="dropdown"
                        value={card.progress}
                        onChange={(e) =>
                          dispatch({
                            type: "changeProgress",
                            id: card.id,
                            progress: e.target.value,
                          })
                        }
                      >
                        {progressOptions.map((opt) => (
                          <option key={opt}>{opt}</option>
                        ))}
                      </select>

                      <form
                        className="comment-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const form = e.target;
                          const comment = form.comment.value.trim();
                          if (comment) {
                            dispatch({
                              type: "addComment",
                              id: card.id,
                              comment,
                            });
                            form.reset();
                          }
                        }}
                      >
                        <input
                          name="comment"
                          type="text"
                          placeholder="Add comment"
                          className="input"
                        />
                      </form>

                      {card.comments.length > 0 && (
                        <div className="comments-section">
                          <p className="comments-label">Comments:</p>
                          {(expandedComments[card.id]
                            ? card.comments
                            : card.comments.slice(0, 3)
                          ).map((c, index) => (
                            <div key={index} className="comment-text">
                              • {c.text}
                            </div>
                          ))}
                          {card.comments.length > 3 && (
                            <button
                              onClick={() =>
                                setExpandedComments((prev) => ({
                                  ...prev,
                                  [card.id]: !prev[card.id],
                                }))
                              }
                              className="toggle-comments"
                            >
                              {expandedComments[card.id]
                                ? "Show less"
                                : "Show all"}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            ))}
          </div>

          <button
            className="view-deleted-button"
            onClick={() => setViewDeleted(true)}
          >
            View Deleted
          </button>
        </>
      )}
    </div>
  );
}
