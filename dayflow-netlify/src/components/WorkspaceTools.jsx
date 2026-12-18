import {
    useEffect,
    useRef,
    useState
} from "react";

import {
    NavLink,
    useNavigate
} from "react-router-dom";

import {
    LayoutDashboard,
    ListTodo,
    CalendarDays,
    Plus,
    Search,
    X
} from "lucide-react";

import "./WorkspaceTools.css";
import { navigation } from "../navigation";


function WorkspaceTools({ onCreate }) {

    const navigate = useNavigate();

    const dialogRef = useRef(null);

    const [query, setQuery] = useState("");


    function openPalette() {

        setQuery("");

        if (!dialogRef.current.open) {

            dialogRef.current.showModal();

        }

    }


    function closePalette() {

        dialogRef.current.close();

    }


    useEffect(() => {

        function shortcuts(event) {

            if (

                (event.ctrlKey || event.metaKey) &&

                event.key.toLowerCase() === "k"

            ) {

                event.preventDefault();

                if (dialogRef.current.open) {

                    closePalette();

                } else {

                    openPalette();

                }

            }

        }

        window.addEventListener("keydown", shortcuts);

        return () => {

            window.removeEventListener(
                "keydown",
                shortcuts
            );

        };

    }, []);


    const results = navigation.filter(item =>

        item.name
            .toLowerCase()
            .includes(query.trim().toLowerCase())

    );


    return (

        <>

            <button
                className="df-command-trigger"
                onClick={openPalette}
                aria-label="Search workspace"
            >

                <Search size={17} />

                <span>Quick Search</span>

                <kbd>Ctrl K</kbd>

            </button>


            <dialog
                className="df-command-dialog"
                ref={dialogRef}
                aria-label="Workspace commands"
                onClick={event => {

                    if (event.target === dialogRef.current) {

                        closePalette();

                    }

                }}
            >

                <div className="df-command-inner">

                    <div className="df-command-input">

                        <Search size={21} />

                        <input
                            value={query}
                            onChange={event =>
                                setQuery(event.target.value)
                            }
                            onKeyDown={event => {

                                if (
                                    event.key === "Enter" &&
                                    results.length
                                ) {

                                    navigate(results[0].path);

                                    closePalette();

                                }

                            }}
                            placeholder="Search workspace..."
                            autoFocus
                        />

                        <button
                            onClick={closePalette}
                            aria-label="Close search"
                        >
                            <X size={21} />
                        </button>

                    </div>


                    <div className="df-command-results">

                        <button
                            onClick={() => {

                                closePalette();

                                onCreate();

                            }}
                        >

                            <Plus size={19} />

                            Create a new task

                        </button>


                        {results.map(item => {

                            const Icon = item.icon;

                            return (

                                <button
                                    key={item.path}
                                    onClick={() => {

                                        navigate(item.path);

                                        closePalette();

                                    }}
                                >

                                    <Icon size={19} />

                                    {item.name}

                                </button>

                            );

                        })}

                    </div>

                </div>

            </dialog>


            {/* MOBILE BOTTOM NAVIGATION */}

            <nav
                className="df-mobile-bottom"
                aria-label="Mobile navigation"
            >

                <NavLink to="/" end>

                    <LayoutDashboard size={21} />

                    Home

                </NavLink>


                <NavLink to="/tasks">

                    <ListTodo size={21} />

                    Tasks

                </NavLink>


                <button
                    className="df-mobile-add"
                    onClick={onCreate}
                    aria-label="Create task"
                >

                    <Plus size={27} />

                </button>


                <NavLink to="/planner">

                    <CalendarDays size={21} />

                    Planner

                </NavLink>


                <button onClick={openPalette}>

                    <Search size={21} />

                    More

                </button>

            </nav>

        </>

    );

}

export default WorkspaceTools;