import { X } from "lucide-react";
import "./TaskModal.css";

function TaskModal({ task, onClose, onSave, busy, error }) {

    function handleSubmit(e) {
        e.preventDefault();

        const data = Object.fromEntries(
            new FormData(e.currentTarget)
        );

        if (!data.title.trim()) return;

        data.title = data.title.trim();
        data.scheduled_time = data.scheduled_time || null;
        data.due_date = data.due_date || null;

        onSave(data);
    }

    return (
        <div className="modal-overlay">

            <div className="modal-box"
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
            >

                <div className="modal-header">
                    <h2 id="modal-title">
                        {task.id ? "Edit Task" : "Create New Task"}
                    </h2>

                    <button onClick={onClose} disabled={busy}
                        aria-label="Close">
                        <X size={22} />
                    </button>
                </div>

                <form className="modal-form" onSubmit={handleSubmit}>

                    <label>
                        Task Title
                        <input
                            name="title"
                            placeholder="What needs to be done?"
                            defaultValue={task.title || ""}
                            maxLength={200}
                            required
                            autoFocus
                        />
                    </label>

                    <label>
                        Description
                        <textarea
                            name="description"
                            placeholder="Add additional details..."
                            defaultValue={task.description || ""}
                            rows={4}
                        />
                    </label>

                    <div className="modal-row">

                        <label>
                            Category

                            <input
                                name="category"
                                list="categories"
                                defaultValue={task.category || ""}
                                placeholder="Select category"
                                maxLength={100}
                            />

                            <datalist id="categories">
                                <option value="DSA" />
                                <option value="Java" />
                                <option value="Development" />
                                <option value="Academic" />
                                <option value="Personal" />
                                <option value="Fitness" />
                                <option value="Creative" />
                            </datalist>
                        </label>

                        <label>
                            Priority

                            <select
                                name="priority"
                                defaultValue={task.priority || "medium"}
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                        </label>

                    </div>

                    <div className="modal-row">

                        <label>
                            Due Date
                            <input
                                name="due_date"
                                type="date"
                                defaultValue={task.due_date || ""}
                                required
                            />
                        </label>

                        <label>
                            Scheduled Time
                            <input
                                name="scheduled_time"
                                type="time"
                                step="1"
                                defaultValue={task.scheduled_time || ""}
                            />
                        </label>

                    </div>

                    {error && <p className="error">{error}</p>}

                    <div className="modal-actions">

                        <button
                            type="button"
                            className="cancel-button"
                            onClick={onClose}
                            disabled={busy}
                        >
                            Cancel
                        </button>

                        <button
                            className="add-button"
                            type="submit"
                            disabled={busy}
                        >
                            {busy
                                ? "Saving..."
                                : task.id
                                ? "Save Changes"
                                : "Create Task"}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default TaskModal;