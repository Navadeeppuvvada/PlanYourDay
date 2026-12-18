import { useState } from "react";

import {
    Circle,
    Clock3,
    CheckCircle2,
    Pencil,
    Trash2,
    CalendarDays,
    GripVertical,
    Plus
} from "lucide-react";

import "./KanbanBoard.css";


const columns = [
    {
        id: "pending",
        title: "To Do",
        icon: Circle,
        color: "#9985ff"
    },
    {
        id: "in_progress",
        title: "In Progress",
        icon: Clock3,
        color: "#f59e0b"
    },
    {
        id: "completed",
        title: "Completed",
        icon: CheckCircle2,
        color: "#10b981"
    }
];


function formatDate(value) {

    if (!value) return "";

    const date = new Date(
        value.length === 10
            ? `${value}T00:00:00`
            : value
    );

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


function formatTime(time) {

    if (!time) return "";

    const [hours, minutes] = time.split(":");

    const hour = Number(hours);

    return `${hour % 12 || 12}:${minutes} ${
        hour >= 12 ? "PM" : "AM"
    }`;
}


function KanbanBoard({
    tasks,
    onStatusChange,
    onEdit,
    onDelete,
    onCreate,
    busy,
    loading
}) {

    const [draggedId, setDraggedId] = useState(null);

    const [activeColumn, setActiveColumn] = useState(null);


    // Start dragging a task
    function handleDragStart(event, task) {

        if (busy) {
            event.preventDefault();
            return;
        }

        event.dataTransfer.setData(
            "text/plain",
            String(task.id)
        );

        event.dataTransfer.effectAllowed = "move";

        setDraggedId(task.id);
    }


    // Allow dropping into a column
    function handleDragOver(event, columnId) {

        if (draggedId === null || busy) return;

        event.preventDefault();

        event.dataTransfer.dropEffect = "move";

        setActiveColumn(columnId);
    }


    // Update status after dropping
    function handleDrop(event, newStatus) {

        event.preventDefault();

        const task = tasks.find(
            item => item.id === draggedId
        );

        if (task && task.status !== newStatus && !busy) {

            onStatusChange(task.id, newStatus);

        }

        setDraggedId(null);

        setActiveColumn(null);
    }


    // Reset dragging state
    function handleDragEnd() {

        setDraggedId(null);

        setActiveColumn(null);
    }


    if (loading) {

        return (
            <div className="empty">
                <Clock3 size={40} />
                <h3>Loading your board...</h3>
            </div>
        );
    }


    return (

        <div className="page-content">

            {/* BOARD HEADER */}


            {/* BOARD SUMMARY */}

            <div className="board-summary">

                <span>
                    {tasks.length} total tasks
                </span>

                <span className="board-summary-divider">
                    •
                </span>

                <span>

                    {
                        tasks.filter(
                            task => task.status === "completed"
                        ).length
                    } completed

                </span>

            </div>


            {/* KANBAN COLUMNS */}

            <div className="kanban-board">

                {columns.map(column => {

                    const Icon = column.icon;

                    const columnTasks = tasks.filter(
                        task => task.status === column.id
                    );

                    return (

                        <div
                            key={column.id}
                            className={`kanban-column ${
                                activeColumn === column.id
                                    ? "drag-over"
                                    : ""
                            }`}
                            style={{
                                "--column-color": column.color
                            }}
                            onDragOver={event =>
                                handleDragOver(event, column.id)
                            }
                            onDrop={event =>
                                handleDrop(event, column.id)
                            }
                        >

                            {/* COLUMN HEADER */}

                            <div className="column-header">

                                <div className="column-title">

                                    <Icon
                                        size={19}
                                        color={column.color}
                                    />

                                    <h3>{column.title}</h3>

                                    <span className="column-count">

                                        {columnTasks.length}

                                    </span>

                                </div>


                                {column.id === "pending" && (

                                    <button
                                        className="board-add-button"
                                        onClick={onCreate}
                                        disabled={busy}
                                        aria-label="Create task"
                                    >
                                        <Plus size={20} />
                                    </button>

                                )}

                            </div>


                            {/* TASK CARDS */}

                            <div className="kanban-cards">

                                {columnTasks.length === 0 && (

                                    <div className="empty-column">

                                        <Icon
                                            size={32}
                                            color={column.color}
                                        />

                                        <p>No tasks here</p>

                                        <small>
                                            Drop a task into this column
                                        </small>

                                    </div>

                                )}


                                {columnTasks.map(task => (

                                    <article
                                        key={task.id}
                                        draggable={!busy}
                                        onDragStart={event =>
                                            handleDragStart(event, task)
                                        }
                                        onDragEnd={handleDragEnd}
                                        className={`kanban-card ${
                                            draggedId === task.id
                                                ? "dragging"
                                                : ""
                                        }`}
                                    >

                                        {/* CARD HEADER */}

                                        <div className="kanban-card-header">

                                            <span
                                                className={`priority ${
                                                    task.priority
                                                }`}
                                            >

                                                {task.priority}

                                            </span>

                                            <GripVertical
                                                size={18}
                                                className="drag-icon"
                                            />

                                        </div>


                                        {/* TASK TITLE */}

                                        <h3
                                            className={
                                                task.status === "completed"
                                                    ? "done"
                                                    : ""
                                            }
                                        >

                                            {task.title}

                                        </h3>


                                        {/* DESCRIPTION */}

                                        {task.description && (

                                            <p className="kanban-description">

                                                {task.description}

                                            </p>

                                        )}


                                        {/* CATEGORY */}

                                        <span className="kanban-category">

                                            {task.category || "General"}

                                        </span>


                                        {/* DATE AND TIME */}

                                        <div className="kanban-deadline">

                                            {task.due_date && (

                                                <span>

                                                    <CalendarDays size={14} />

                                                    {formatDate(task.due_date)}

                                                </span>

                                            )}


                                            {task.scheduled_time && (

                                                <span>

                                                    <Clock3 size={14} />

                                                    {formatTime(
                                                        task.scheduled_time
                                                    )}

                                                </span>

                                            )}

                                        </div>


                                        {/* CARD FOOTER */}

                                        <div className="kanban-card-footer">

                                            <select
                                                className="status-select"
                                                value={task.status}
                                                disabled={busy}
                                                aria-label={`Status of ${task.title}`}
                                                onChange={event =>
                                                    onStatusChange(
                                                        task.id,
                                                        event.target.value
                                                    )
                                                }
                                            >

                                                <option value="pending">
                                                    To Do
                                                </option>

                                                <option value="in_progress">
                                                    In Progress
                                                </option>

                                                <option value="completed">
                                                    Completed
                                                </option>

                                            </select>


                                            <div className="kanban-actions">

                                                <button
                                                    className="edit-button"
                                                    onClick={() =>
                                                        onEdit(task)
                                                    }
                                                    disabled={busy}
                                                    aria-label="Edit task"
                                                >
                                                    <Pencil size={16} />
                                                </button>


                                                <button
                                                    className="delete"
                                                    onClick={() =>
                                                        onDelete(task.id)
                                                    }
                                                    disabled={busy}
                                                    aria-label="Delete task"
                                                >
                                                    <Trash2 size={16} />
                                                </button>

                                            </div>

                                        </div>

                                    </article>

                                ))}

                            </div>

                        </div>

                    );

                })}

            </div>

        </div>

    );
}

export default KanbanBoard;