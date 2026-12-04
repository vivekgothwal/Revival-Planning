const tbody = document.querySelector("#activityTable tbody");
const COL_SERIAL = 0;
const COL_ACTIVITY = 1;
const COL_DURATION = 2;
const COL_DEPENDENCY = 3;
const COL_RELATIONSHIP = 4;
const COL_START = 5;
const COL_END = 6;
const COL_ACTION = 7;
const CELL_WIDTH = 40;
const CELL_GAP = 1;
const GRID_STEP = CELL_WIDTH + CELL_GAP;

let schedule = [];

document
.getElementById("addActivity")
.addEventListener("click", () => addActivity());

// ==========================================
// SAVE / LOAD PLAN BUTTONS
// ==========================================

const toolbar = document.querySelector(".toolbar");

if(toolbar){

    const saveButton = document.createElement("button");

    saveButton.type = "button";
    saveButton.id = "savePlan";
    saveButton.textContent = "💾 Save Plan";

    const loadButton = document.createElement("button");

    loadButton.type = "button";
    loadButton.id = "loadPlan";
    loadButton.textContent = "📂 Load Plan";

    const loadInput = document.createElement("input");

    loadInput.type = "file";
    loadInput.id = "loadPlanInput";
    loadInput.accept = ".json";
    loadInput.style.display = "none";

    toolbar.appendChild(saveButton);
    toolbar.appendChild(loadButton);
    toolbar.appendChild(loadInput);


    // SAVE
    saveButton.addEventListener("click", savePlan);


    // LOAD
    loadButton.addEventListener("click", () => {

        loadInput.value = "";
        loadInput.click();

    });


    loadInput.addEventListener(
        "change",
        loadPlan
    );

}

function createActivityRow(row, activity="", duration=""){

if(!row.dataset.activityId){

    row.dataset.activityId =
    "A" + Date.now() + Math.random().toString(36).substring(2,7);

}    
row.innerHTML = `

    <td></td>

    <td>
        <input
        type="text"
        value="${activity}"
        placeholder="Activity">
    </td>

    <td>
        <input
        type="number"
        step="0.25"
        min="0.25"
        value="${duration}">
    </td>

    <td>

        <select
            class="dependency"
            onchange="handleDependencyChange(this)">

            <option value="">
                None
            </option>

        </select>

        <input
            type="datetime-local"
            class="independent-start-time"
            style="display:block; margin-top:5px;"
            onchange="updateSchedule();">

    </td>

    <td>

    <select
        class="relationship"
        style="display:none;"
        onchange="updateSchedule();">

        <option value="FS">
            Finish → Start
        </option>

        <option value="SS">
            Start → Start
        </option>

        <option value="FF">
            Finish → Finish
        </option>

    </select>

    <input
        type="number"
        class="lead-lag"
        step="0.25"
        value="0"
        placeholder="Lead/Lag hrs"
        style="display:none; margin-top:5px; width:90px;"
        onchange="updateSchedule();">

</td>

    <td>-</td>

    <td>-</td>

    <td>

        <button onclick="moveUp(this)">⬆</button>

        <button onclick="moveDown(this)">⬇</button>

        <button onclick="insertRow(this)">➕</button>

        <button onclick="deleteRow(this)">🗑</button>

    </td>

    `;

}

function updateDependencyOptions(){

    const rows = [...tbody.rows];

    rows.forEach((row, currentIndex) => {

        const dependencySelect =
        row.cells[COL_DEPENDENCY]
        .querySelector(".dependency");

        if(!dependencySelect){
            return;
        }

        const currentValue =
        dependencySelect.value;

        dependencySelect.innerHTML = "";


        // =========================
        // NONE
        // =========================

        const noneOption =
        document.createElement("option");

        noneOption.value = "";

        noneOption.textContent = "None";

        dependencySelect.appendChild(noneOption);


        // =========================
        // ALL OTHER ACTIVITIES
        // =========================

        rows.forEach((otherRow, otherIndex) => {

            // Do not allow an activity
            // to depend on itself

            if(otherIndex === currentIndex){
                return;
            }


            const activityInput =
            otherRow
            .cells[COL_ACTIVITY]
            .querySelector("input");

            if(!activityInput){
                return;
            }


            const activity =
            activityInput.value.trim();

            if(activity === ""){
                return;
            }


            const option =
            document.createElement("option");

            option.value =
otherRow.dataset.activityId;


            option.textContent =
            (otherIndex + 1) +
            ". " +
            activity;

            dependencySelect.appendChild(option);

        });


        // =========================
        // RESTORE PREVIOUS SELECTION
        // =========================

        if(
            [...dependencySelect.options]
            .some(option =>
                option.value === currentValue
            )
        ){

            dependencySelect.value =
            currentValue;

        }
        else{

            dependencySelect.value = "";

        }

    });

}

// ==========================================
// SAVE PLAN
// ==========================================

function savePlan(){

    const rows = [...tbody.rows];

    const activities = rows.map(row => {

        const activityInput =
            row.cells[COL_ACTIVITY]
            ?.querySelector("input");

        const durationInput =
            row.cells[COL_DURATION]
            ?.querySelector("input");

        const dependencySelect =
            row.cells[COL_DEPENDENCY]
            ?.querySelector(".dependency");

        const relationshipSelect =
            row.cells[COL_RELATIONSHIP]
            ?.querySelector(".relationship");

        const leadLagInput =
            row.cells[COL_RELATIONSHIP]
            ?.querySelector(".lead-lag");

        const independentStartInput =
            row.cells[COL_DEPENDENCY]
            ?.querySelector(".independent-start-time");


        return {

            activityId:
                row.dataset.activityId || "",

            activity:
                activityInput
                ? activityInput.value
                : "",

            duration:
                durationInput
                ? durationInput.value
                : "",

            dependency:
                dependencySelect
                ? dependencySelect.value
                : "",

            relationship:
                relationshipSelect
                ? relationshipSelect.value
                : "",

            leadLag:
                leadLagInput
                ? leadLagInput.value
                : "",

            independentStart:
                independentStartInput
                ? independentStartInput.value
                : ""

        };

    });


    const plan = {

        version: 1,

        savedAt:
            new Date().toISOString(),

        unitName:
            document
            .getElementById("unitName")
            .value,

        workDescription:
            document
            .getElementById("workDescription")
            .value,

        stopTime:
            document
            .getElementById("stopTime")
            .value,

        activities:
            activities

    };


    const json =
        JSON.stringify(
            plan,
            null,
            4
        );


    const blob =
        new Blob(
            [json],
            {
                type:
                    "application/json"
            }
        );


    const url =
        URL.createObjectURL(blob);


    const link =
        document.createElement("a");

    link.href = url;

    const unitName =
        plan.unitName
        .trim()
        .replace(
            /[\\/:*?"<>|]/g,
            "_"
        )
        || "Unit";

    link.download =
        "Revival_Plan_" +
        unitName +
        ".json";


    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);


    showScheduleWarning(
        "Plan saved successfully.",
        "success"
    );

}

// ==========================================
// LOAD PLAN
// ==========================================

function loadPlan(event){

    const file =
        event.target.files[0];

    if(!file){
        return;
    }


    const reader =
        new FileReader();


    reader.onload = function(e){

        try{

            const plan =
                JSON.parse(
                    e.target.result
                );


            if(
                !plan ||
                !Array.isArray(
                    plan.activities
                )
            ){

                throw new Error(
                    "Invalid plan file."
                );

            }


            // ==================================
            // BASIC INFORMATION
            // ==================================

            document
            .getElementById("unitName")
            .value =
                plan.unitName || "";


            document
            .getElementById("workDescription")
            .value =
                plan.workDescription || "";


            document
            .getElementById("stopTime")
            .value =
                plan.stopTime || "";


            // ==================================
            // REMOVE CURRENT ACTIVITY ROWS
            // ==================================

            tbody.innerHTML = "";


            // ==================================
            // RESTORE ACTIVITIES
            // ==================================

            plan.activities.forEach(item => {

                addActivity(
                    item.activity || "",
                    item.duration || ""
                );


                const row =
                    tbody.lastElementChild;


                if(!row){
                    return;
                }


                // Restore Activity ID
                if(item.activityId){

                    row.dataset.activityId =
                        item.activityId;

                }


                // Dependency
                const dependencySelect =
                    row.cells[
                        COL_DEPENDENCY
                    ]?.querySelector(
                        ".dependency"
                    );


                if(dependencySelect){

                    dependencySelect.value =
                        item.dependency || "";

                }


                // Relationship
                const relationshipSelect =
                    row.cells[
                        COL_RELATIONSHIP
                    ]?.querySelector(
                        ".relationship"
                    );


                if(relationshipSelect){

                    relationshipSelect.value =
                        item.relationship || "";

                }


                // Lead / Lag
                const leadLagInput =
                    row.cells[
                        COL_RELATIONSHIP
                    ]?.querySelector(
                        ".lead-lag"
                    );


                if(leadLagInput){

                    leadLagInput.value =
                        item.leadLag || "";

                }


                // Independent start
                const independentStartInput =
                    row.cells[
                        COL_DEPENDENCY
                    ]?.querySelector(
                        ".independent-start-time"
                    );


                if(independentStartInput){

                    independentStartInput.value =
                        item.independentStart || "";

                }

            });


           // ==================================
// RESTORE DEPENDENCY OPTIONS
// ==================================

updateDependencyOptions();


// ==================================
// RESTORE DEPENDENCY VALUES
// ==================================

[...tbody.rows].forEach((row, index) => {

    const item =
        plan.activities[index];

    if(!item){
        return;
    }


    const dependencySelect =
        row.cells[
            COL_DEPENDENCY
        ]?.querySelector(
            ".dependency"
        );

    if(dependencySelect){

        dependencySelect.value =
            item.dependency || "";

    }


    const relationshipSelect =
        row.cells[
            COL_RELATIONSHIP
        ]?.querySelector(
            ".relationship"
        );

    if(relationshipSelect){

        relationshipSelect.value =
            item.relationship || "";

    }


    const leadLagInput =
        row.cells[
            COL_RELATIONSHIP
        ]?.querySelector(
            ".lead-lag"
        );

    if(leadLagInput){

        leadLagInput.value =
            item.leadLag || "";

    }


    const independentStartInput =
        row.cells[
            COL_DEPENDENCY
        ]?.querySelector(
            ".independent-start-time"
        );

    if(independentStartInput){

        independentStartInput.value =
            item.independentStart || "";

    }

});


// ==================================
// UPDATE SCHEDULE
// ==================================

updateSchedule();


// ==================================
// VALIDATION / READY STATUS
// ==================================

updateInputValidation();

checkReadyToExport();


showScheduleWarning(
    "Plan loaded successfully.",
    "success"
);

}


        catch(error){

            console.error(
                "Load Plan Error:",
                error
            );


            showScheduleWarning(
                "Unable to load the selected plan file."
            );

        }

    };


    reader.readAsText(file);

}

function addActivity(activity="", duration=""){

    const row = tbody.insertRow();

    createActivityRow(row, activity, duration);

    attachEvents(row);

    updateSerial();
updateDependencyOptions();

    updateSchedule();


}

function handleDependencyChange(select){

    const row =
    select.closest("tr");

    const relationship =
    row.cells[COL_RELATIONSHIP]
    .querySelector(".relationship");

    const leadLag =
    row.cells[COL_RELATIONSHIP]
    .querySelector(".lead-lag");

    const startInput =
    row.cells[COL_DEPENDENCY]
    .querySelector(".independent-start-time");


    if(select.value === ""){

        /*
            Independent activity
        */

        relationship.style.display =
        "none";

        leadLag.style.display =
        "none";

        startInput.style.display =
        "block";

    }
    else{

        /*
            Dependent activity
        */

        relationship.style.display =
        "block";

        leadLag.style.display =
        "block";

        startInput.style.display =
        "none";

    }


    updateSchedule();

}

function attachEvents(row){

    row.querySelectorAll("input").forEach(control=>{

        control.addEventListener("input",()=>{

            ensureBlankRow();

            updateSchedule();
updateDependencyOptions();
updateInputValidation();
checkReadyToExport();

        });

    });

}

function moveDown(button){

    const row = button.closest("tr");

    const next = row.nextElementSibling;

    if(next){

        tbody.insertBefore(next, row);

        updateSerial();
updateDependencyOptions();

        updateSchedule();

    }

}

function insertRow(button){

    const currentRow = button.closest("tr");

    const newRow = tbody.insertRow(currentRow.rowIndex);

    createActivityRow(newRow);

    attachEvents(newRow);

    updateSerial();

    updateSchedule();

    newRow.cells[COL_ACTIVITY]
          .querySelector("input")
          .focus();

}

function moveUp(button){

    const row = button.closest("tr");

    const previous = row.previousElementSibling;

    if(previous){

        tbody.insertBefore(row, previous);

        updateSerial();

        updateDependencyOptions();
updateSchedule();

    }

}

function deleteRow(button){

    const row =
    button.closest("tr");

    /*
        Save the Activity ID of the
        activity being deleted
    */

    const deletedActivityId =
    row.dataset.activityId;


    /*
        Remove the row
    */

    row.remove();


    /*
        Update serial numbers
    */

    updateSerial();


    /*
        Check whether any remaining
        activity was dependent on
        the deleted activity
    */

    const rows =
    [...tbody.rows];

    let affectedActivity = null;


    rows.forEach(otherRow => {

        const dependencySelect =
        otherRow
        .cells[COL_DEPENDENCY]
        .querySelector(".dependency");

        if(!dependencySelect){
            return;
        }


        if(
            dependencySelect.value ===
            deletedActivityId
        ){

            const activityInput =
            otherRow
            .cells[COL_ACTIVITY]
            .querySelector("input");

            affectedActivity =
            activityInput
            ? activityInput.value.trim()
            : "";


            /*
                Reset dependency
            */

            dependencySelect.value = "";


            /*
                Show manual start time
            */

            const startInput =
            otherRow
            .cells[COL_DEPENDENCY]
            .querySelector(
                ".independent-start-time"
            );

            if(startInput){

                startInput.style.display =
                "block";

            }


            /*
                Hide relationship
            */

            const relationship =
            otherRow
            .cells[COL_RELATIONSHIP]
            .querySelector(
                ".relationship"
            );

            if(relationship){

                relationship.style.display =
                "none";

            }

        }

    });


    /*
        Refresh dependency dropdowns
    */

    updateDependencyOptions();


    /*
        Show warning if required
    */

    if(affectedActivity){

        showScheduleWarning(
            "Dependency removed for \"" +
            affectedActivity +
            "\" because the linked activity was deleted."
        );

    }


    /*
        Recalculate schedule
    */

    updateSchedule();

}

function formatDate(date){

    const d = String(date.getDate()).padStart(2,"0");
    const m = String(date.getMonth()+1).padStart(2,"0");
    const y = date.getFullYear();

    const h = String(date.getHours()).padStart(2,"0");
    const min = String(date.getMinutes()).padStart(2,"0");

    return `${d}-${m}-${y} ${h}:${min}`;

}

function showScheduleWarning(message, type = "warning"){

    const warning =
        document.getElementById("scheduleWarning");

    if(type === "success"){

        warning.textContent =
            "✓ " + message;

        warning.style.color = "green";

    }else{

        warning.innerHTML =
            "⚠ " + message;

        warning.style.color = "red";

    }

    warning.style.display =
        "block";

}

function clearScheduleWarning(){

    const warning =
    document.getElementById("scheduleWarning");

    warning.textContent = "";

    warning.style.display =
    "none";

}

function checkReadyToExport(){

    const unitName =
        document.getElementById("unitName")
        .value
        .trim();

    const workDescription =
        document.getElementById("workDescription")
        .value
        .trim();

    const stopTime =
        document.getElementById("stopTime")
        .value
        .trim();

    const activityInputs =
        [...tbody.rows].map(
            row =>
            row.cells[COL_ACTIVITY]
            ?.querySelector("input")
        ).filter(Boolean);

    const hasActivity =
        activityInputs.some(
            input =>
            input.value.trim() !== ""
        );


    if(
    unitName !== "" &&
    workDescription !== "" &&
    stopTime !== "" &&
    hasActivity
){
    showScheduleWarning(
        "Ready to export",
        "success"
    );
}

}

function validateScheduleTimes(){

    const stopValue =
    document.getElementById("stopTime").value;

    if(stopValue === ""){

        return true;

    }

    const stopTime =
    new Date(stopValue);


    for(const item of schedule){

        if(item.start < stopTime){

            showScheduleWarning(
                'Activity "' +
                item.activity +
                '" starts before the Unit Stoppage Time.'
            );

            return false;

        }

    }

    return true;

}

function validateTimelinePositions(){

    for(const item of schedule){

        if(item.startHour < 0){

            showScheduleWarning(
                'Invalid timeline position for "' +
                item.activity +
                '". The activity starts before the Unit Stoppage Time.'
            );

            return false;

        }

        if(item.endHour < 0){

            showScheduleWarning(
                'Invalid timeline position for "' +
                item.activity +
                '". The activity ends before the Unit Stoppage Time.'
            );

            return false;

        }

        if(item.endHour < item.startHour){

            showScheduleWarning(
                'Invalid timeline for "' +
                item.activity +
                '". End time occurs before Start time.'
            );

            return false;

        }

    }

    return true;

}

function buildSchedule(){

    schedule = [];
clearScheduleWarning();

    const stopValue =
    document.getElementById("stopTime").value;

    if(stopValue === ""){

        return false;

    }

    const stopTime =
    new Date(stopValue);

    const rows =
    [...tbody.rows];


    /*
        ==========================================
        1. READ ALL ACTIVITIES
        ==========================================
    */

    const activities = [];

    rows.forEach((row, index) => {

        const activityInput =
        row.cells[COL_ACTIVITY]
        .querySelector("input");

        const durationInput =
        row.cells[COL_DURATION]
        .querySelector("input");

        const dependencySelect =
        row.cells[COL_DEPENDENCY]
        .querySelector(".dependency");

        const relationshipSelect =
        row.cells[COL_RELATIONSHIP]
        .querySelector(".relationship");

	const leadLagInput =
	row.cells[COL_RELATIONSHIP]
	.querySelector(".lead-lag");

        const startInput =
        row.cells[COL_DEPENDENCY]
        .querySelector(".independent-start-time");


        const activity =
        activityInput.value.trim();

        const duration =
        parseFloat(durationInput.value);

        const dependency =
        dependencySelect
        ? dependencySelect.value
        : "";

        const relationship =
        relationshipSelect
        ? relationshipSelect.value
        : "";

	const leadLag =
	leadLagInput
	? parseFloat(leadLagInput.value) || 0
	: 0;

        const independentStart =
        startInput
        ? startInput.value
        : "";


        if(
            activity === "" ||
            isNaN(duration) ||
            duration <= 0
        ){

            return;

        }

if(dependency !== ""){

    const dependencyIndex =
    parseInt(dependency);

    if(dependencyIndex === index){

        showScheduleWarning(
            "An activity cannot depend on itself: " +
            activity
        );

        return;

    }

}
        activities.push({

    row: row,

    index: index,

    activityId:
    row.dataset.activityId,

    activity: activity,

    duration: duration,

    dependency: dependency,

relationship: relationship,

leadLag: leadLag,

independentStart: independentStart,

    start: null,

    end: null,

    calculated: false

});

    });


    /*
        ==========================================
        2. FUNCTION TO CALCULATE ONE ACTIVITY
        ==========================================
    */

    function calculateActivity(item, path = []){

        if(item.calculated){

            return true;

        }
if(path.includes(item.index)){

        const cycleStart =
        path.indexOf(item.index);

        const cycle =
        path
        .slice(cycleStart)
        .concat(item.index);

        const cycleNames =
        cycle.map(index => {

            const activity =
            activities.find(
                a => a.index === index
            );

            return activity
                ? activity.activity
                : "Unknown";

        });

        showScheduleWarning(
            "Circular dependency detected: " +
            cycleNames.join(" → ")
        );

        return false;

    }

    path.push(item.index);


        /*
            --------------------------------------
            NO DEPENDENCY
            --------------------------------------
        */

        if(item.dependency === ""){

            if(item.independentStart){

                item.start =
                new Date(item.independentStart);

            }
            else{

                item.start =
                new Date(stopTime);

            }

            item.end =
            new Date(
                item.start.getTime() +
                item.duration * 3600000
            );

            item.calculated = true;

            return true;

        }


        /*
            --------------------------------------
            FIND PREDECESSOR
            --------------------------------------
        */

        const predecessor =
activities.find(
    activity =>
    activity.activityId === item.dependency
);


        if(!predecessor){

    showScheduleWarning(
        "Invalid dependency for activity: " +
        item.activity
    );

    return false;

}


        /*
            Calculate predecessor first
        */

        if(!calculateActivity(predecessor, [...path])){

    return false;

}


        /*
            --------------------------------------
            FINISH → START
            --------------------------------------
        */

        if(item.relationship === "FS"){

    item.start =
    new Date(
        predecessor.end.getTime() +
        item.leadLag * 3600000
    );

    item.end =
    new Date(
        item.start.getTime() +
        item.duration * 3600000
    );

}


        /*
            --------------------------------------
            START → START
            --------------------------------------
        */

        else if(item.relationship === "SS"){

    item.start =
    new Date(
        predecessor.start.getTime() +
        item.leadLag * 3600000
    );

    item.end =
    new Date(
        item.start.getTime() +
        item.duration * 3600000
    );

}


        /*
            --------------------------------------
            FINISH → FINISH
            --------------------------------------
        */

        else if(item.relationship === "FF"){

    item.end =
    new Date(
        predecessor.end.getTime() +
        item.leadLag * 3600000
    );

    item.start =
    new Date(
        item.end.getTime() -
        item.duration * 3600000
    );

}


        else{

            return false;

        }


        item.calculated = true;

        return true;

    }


    /*
        ==========================================
        3. CALCULATE EVERY ACTIVITY
        ==========================================
    */

    activities.forEach(item => {

        calculateActivity(item);

    });


    /*
        ==========================================
        4. CREATE FINAL SCHEDULE
        ==========================================
    */

    activities.forEach(item => {

    if(
        !item.calculated ||
        !item.start ||
        !item.end
    ){

        if(
            !document
            .getElementById("scheduleWarning")
            .textContent
        ){

            showScheduleWarning(
                "Unable to calculate schedule for: " +
                item.activity
            );

        }

        return;

    }


        const startHour =
        (
            item.start.getTime() -
            stopTime.getTime()
        ) / 3600000;


        const endHour =
        (
            item.end.getTime() -
            stopTime.getTime()
        ) / 3600000;


        schedule.push({

            id: schedule.length + 1,

            row: item.row,

            activity: item.activity,

            duration: item.duration,

            start: item.start,

            end: item.end,

            startHour: startHour,

            endHour: endHour

        });

    });


    return true;

}

function updateSchedule(){

    if(!buildSchedule()){

        document.getElementById("syncTime").textContent="--";

        return;

    }

    refreshTable();

    refreshSummary();

validateScheduleTimes();
validateTimelinePositions();
drawGantt();

}

function refreshTable(){

    schedule.forEach(item=>{

        item.row.cells[COL_START].textContent =
        formatDate(item.start);

        item.row.cells[COL_END].textContent =
        formatDate(item.end);

    });

}

function refreshSummary(){

    document.getElementById("totalActivities").textContent =
    schedule.length;

    const totalHours =
    schedule.reduce(
        (sum,item)=>sum+item.duration,
        0
    );

    document.getElementById("totalHours").textContent =
    totalHours;

    if(schedule.length>0){

        document.getElementById("syncTime").textContent =
        formatDate(
            schedule[schedule.length-1].end
        );

    }

}

function drawGantt(){

    const gantt =
    document.getElementById("ganttChart");

    gantt.innerHTML = "";

    if(schedule.length === 0){

        return;

    }

    const stopTime =
    new Date(document.getElementById("stopTime").value);

const timelineStart =
new Date(stopTime);

timelineStart.setMinutes(0,0,0);

    const latestEndTime =
Math.max(
    ...schedule.map(item =>
        item.end.getTime()
    )
);

const totalDurationHours =
(latestEndTime -
timelineStart.getTime()) / 3600000;

const totalHours =
Math.ceil(totalDurationHours);


    /*
        =========================
        MAIN GANTT WIDTH
        =========================
    */

    const timelineWidth =
    totalHours * GRID_STEP;


    /*
        =========================
        DATE HEADER
        =========================
    */

    const dateHeader =
    document.createElement("div");

    dateHeader.className =
    "gantt-date-header";

    dateHeader.style.width =
    (250 + timelineWidth) + "px";


    const activityDateCell =
    document.createElement("div");

    activityDateCell.className =
    "gantt-activity-date-header";

    activityDateCell.textContent =
    "Timeline";

    dateHeader.appendChild(activityDateCell);


    let dateStartHour = 0;

    for(let h = 0; h < totalHours; h++){

        const current =
        new Date(stopTime);

        current.setHours(
            current.getHours() + h
        );


        const next =
        new Date(stopTime);

        next.setHours(
            next.getHours() + h + 1
        );


        const currentDate =
        current.toDateString();

        const nextDate =
        next.toDateString();


        /*
            Create date block when
            date changes OR timeline ends
        */

        if(
            currentDate !== nextDate ||
            h === totalHours - 1
        ){

            const dateCell =
            document.createElement("div");

            dateCell.className =
            "gantt-date-cell";


            const hoursInDate =
            h - dateStartHour + 1;


            dateCell.style.width =
            (hoursInDate * GRID_STEP) + "px";


            dateCell.style.minWidth =
            (hoursInDate * GRID_STEP) + "px";


            dateCell.textContent =
            String(current.getDate()).padStart(2,"0") +
            "-" +
            String(current.getMonth() + 1).padStart(2,"0") +
            "-" +
            current.getFullYear();


            dateHeader.appendChild(
                dateCell
            );


            dateStartHour =
            h + 1;

        }

    }


    gantt.appendChild(dateHeader);


    /*
        =========================
        HOUR HEADER
        =========================
    */

    const header =
    document.createElement("div");

    header.className =
    "gantt-header";

    header.style.width =
    (250 + timelineWidth) + "px";


    const activityCell =
    document.createElement("div");

    activityCell.className =
    "gantt-activity-header";

    activityCell.textContent =
    "Activity";

    header.appendChild(
        activityCell
    );


    for(let h = 0; h < totalHours; h++){

        const cell =
        document.createElement("div");

        cell.className =
        "gantt-hour";


        const t =
new Date(timelineStart);

t.setHours(
    t.getHours() + h
);


        cell.textContent =
String(t.getHours()).padStart(2,"0") +
":00";


        if(t.getHours() === 0){

            cell.classList.add(
                "midnight"
            );

        }


        header.appendChild(cell);

    }


    gantt.appendChild(header);


    /*
        =========================
        ACTIVITY ROWS
        =========================
    */

    schedule.forEach(item=>{

        const row =
        document.createElement("div");

        row.className =
        "gantt-row";

        row.style.width =
        (250 + timelineWidth) + "px";


        /*
            Activity Name
        */

        const label =
        document.createElement("div");

        label.className =
        "gantt-label";

        label.textContent =
        item.activity;

        row.appendChild(label);


        /*
            Timeline
        */

        const timeline =
        document.createElement("div");

        timeline.className =
        "gantt-timeline";

        timeline.style.width =
        timelineWidth + "px";


        /*
            Background Grid
        */

        for(let i = 0;
            i < totalHours;
            i++){

            const cell =
            document.createElement("div");

            cell.className =
            "gantt-cell";


            const t =
new Date(timelineStart);

t.setHours(
    t.getHours() + i
);


            if(t.getHours() === 0){

                cell.classList.add(
                    "midnight"
                );

            }


            timeline.appendChild(cell);

        }
/*
    Midnight separator
*/

for(let i = 0; i < totalHours; i++){

    const t =
    new Date(stopTime);

    t.setHours(
        t.getHours() + i
    );

    if(t.getHours() === 0){

        const midnightLine =
        document.createElement("div");

        midnightLine.className =
        "gantt-midnight-line";

        midnightLine.style.left =
        (i * GRID_STEP) + "px";

        timeline.appendChild(
            midnightLine
        );

    }

}


        /*
            Continuous Activity Bar
        */

        const bar =
        document.createElement("div");

        bar.className =
        "gantt-bar";

if(item.startHour < 0){

    return;

}


        bar.textContent =
        item.duration + " hrs";


       const barStartHours =
(item.start.getTime() -
timelineStart.getTime()) / 3600000;

bar.style.left =
(barStartHours * GRID_STEP) + "px";


        bar.style.width =
        (item.duration * GRID_STEP -
        CELL_GAP) + "px";


        bar.title =
        item.activity +
        "\nStart: " +
        formatDate(item.start) +
        "\nEnd: " +
        formatDate(item.end) +
        "\nDuration: " +
        item.duration +
        " hrs";


        timeline.appendChild(bar);


        row.appendChild(
            timeline
        );


        gantt.appendChild(
            row
        );

    });

}

function updateSerial(){

    [...tbody.rows].forEach((row,index)=>{

        row.cells[COL_SERIAL].textContent=index+1;

    });

}

function exportExcel(){

    if(schedule.length === 0){

        alert(
            "Please add at least one activity before exporting."
        );

        return;

    }


    /*
        ================================
        CREATE WORKBOOK
        ================================
    */

    const workbook =
    XLSX.utils.book_new();


    /*
        ================================
        PLAN INFORMATION
        ================================
    */

    const unitName =
    document
    .getElementById("unitName")
    .value
    .trim();

    const workDescription =
    document
    .getElementById("workDescription")
    .value
    .trim();

    const stopTime =
    document
    .getElementById("stopTime")
    .value;


    /*
        ================================
        SHEET DATA
        ================================
    */

    const data = [];


    data.push([
        "TENTATIVE REVIVAL PLAN"
    ]);

    data.push([]);

    data.push([
        "Unit Name",
        unitName
    ]);

    data.push([
        "Work Description",
        workDescription
    ]);

    data.push([
        "Unit Stoppage Time",
        stopTime
    ]);

    data.push([]);


    /*
        ================================
        TABLE HEADER
        ================================
    */

    data.push([
        "Sl",
        "Activity",
        "Duration (hrs)",
        "Dependency",
        "Relationship",
        "Lead/Lag (hrs)",
        "Start",
        "End"
    ]);


    /*
        ================================
        CREATE ACTIVITY ID MAP
        ================================
    */

    const activityMap =
    new Map();


    [...tbody.rows].forEach(row => {

        const activityInput =
        row
        .cells[COL_ACTIVITY]
        .querySelector("input");


        if(!activityInput){
            return;
        }


        const activity =
        activityInput
        .value
        .trim();


        if(activity === ""){
            return;
        }


        activityMap.set(
            row.dataset.activityId,
            activity
        );

    });


    /*
        ================================
        ADD SCHEDULE DATA
        ================================
    */

    schedule.forEach((item, index) => {

        const row =
        item.row;


        /*
            Dependency
        */

        const dependencySelect =
        row
        .cells[COL_DEPENDENCY]
        .querySelector(".dependency");


        const dependencyId =
        dependencySelect
        ? dependencySelect.value
        : "";


        let dependencyName =
        "None";


        if(dependencyId !== ""){

            dependencyName =
            activityMap.get(
                dependencyId
            ) || "Unknown";

        }


        /*
            Relationship
        */

        const relationshipSelect =
        row
        .cells[COL_RELATIONSHIP]
        .querySelector(".relationship");


        let relationship = "";


        if(
            relationshipSelect &&
            relationshipSelect.style.display !== "none"
        ){

            relationship =
            relationshipSelect.value;

        }


        /*
            Lead / Lag
        */

        const leadLagInput =
        row
        .cells[COL_RELATIONSHIP]
        .querySelector(".lead-lag");


        const leadLag =
        leadLagInput
        ? parseFloat(
            leadLagInput.value
        ) || 0
        : 0;


        /*
            Add row
        */

        data.push([

            index + 1,

            item.activity,

            item.duration,

            dependencyName,

            relationship,

            leadLag,

            formatDate(item.start),

            formatDate(item.end)

        ]);

    });


    /*
        ================================
        CREATE WORKSHEET
        ================================
    */

    const worksheet =
    XLSX.utils.aoa_to_sheet(data);


    /*
        ================================
        COLUMN WIDTHS
        ================================
    */

    worksheet["!cols"] = [

        { wch: 6 },    // Sl
        { wch: 45 },   // Activity
        { wch: 15 },   // Duration
        { wch: 35 },   // Dependency
        { wch: 18 },   // Relationship
        { wch: 16 },   // Lead/Lag
        { wch: 22 },   // Start
        { wch: 22 }    // End

    ];


    /*
        ================================
        ADD SHEET
        ================================
    */

    XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Revival Plan"
    );
createExcelGanttSheet(workbook);


    /*
        ================================
        FILE NAME
        ================================
    */

    const safeUnitName =
    unitName
    .replace(
        /[\\/:*?"<>|]/g,
        "_"
    )
    || "Unit";


    const fileName =
    "Revival_Plan_" +
    safeUnitName +
    ".xlsx";


    /*
        ================================
        DOWNLOAD
        ================================
    */

    XLSX.writeFile(
        workbook,
        fileName
    );

}

document
.getElementById("exportExcel")
.addEventListener(
    "click",
    exportExcelJS
);

function createExcelGanttSheet(workbook){

    if(schedule.length === 0){
        return;
    }

    /*
        ==========================================
        TIMELINE
        ==========================================
    */

    const stopValue =
    document.getElementById("stopTime").value;

    if(stopValue === ""){
        return;
    }

    const stopTime =
    new Date(stopValue);

    const timelineStart =
    new Date(stopTime);

    timelineStart.setMinutes(0,0,0);


    /*
        Find latest activity end
    */

    const latestEndTime =
    Math.max(
        ...schedule.map(item =>
            item.end.getTime()
        )
    );


    const totalHours =
    Math.ceil(
        (
            latestEndTime -
            timelineStart.getTime()
        ) / 3600000
    );


    /*
        ==========================================
        CREATE DATA
        ==========================================
    */

    const data = [];


    /*
        DATE HEADER
    */

    const dateRow = [];

    dateRow.push("Timeline");


    for(let h = 0; h < totalHours; h++){

        const current =
        new Date(timelineStart);

        current.setHours(
            current.getHours() + h
        );


        dateRow.push(
            String(current.getDate()).padStart(2,"0") +
            "-" +
            String(current.getMonth() + 1).padStart(2,"0") +
            "-" +
            current.getFullYear()
        );

    }


    data.push(dateRow);


    /*
        TIME HEADER
    */

    const timeRow = [];

    timeRow.push("Activity");


    for(let h = 0; h < totalHours; h++){

        const current =
        new Date(timelineStart);

        current.setHours(
            current.getHours() + h
        );


        timeRow.push(
            String(current.getHours()).padStart(2,"0") +
            ":00"
        );

    }


    data.push(timeRow);


    /*
        ==========================================
        ACTIVITY ROWS
        ==========================================
    */

    schedule.forEach(item => {

        const row = [];

        row.push(item.activity);


        const activityStart =
        (
            item.start.getTime() -
            timelineStart.getTime()
        ) / 3600000;


        const activityEnd =
        (
            item.end.getTime() -
            timelineStart.getTime()
        ) / 3600000;


        for(let h = 0; h < totalHours; h++){

            const cellStart = h;

            const cellEnd = h + 1;


            if(
                activityStart < cellEnd &&
                activityEnd > cellStart
            ){

                row.push(
                    item.duration + " hrs"
                );

            }
            else{

                row.push("");

            }

        }


        data.push(row);

    });


    /*
        ==========================================
        CREATE WORKSHEET
        ==========================================
    */

    const worksheet =
    XLSX.utils.aoa_to_sheet(data);


    /*
        ==========================================
        COLUMN WIDTHS
        ==========================================
    */

    const columnWidths = [

        { wch: 42 }

    ];


    for(let h = 0; h < totalHours; h++){

        columnWidths.push({
            wch: 9
        });

    }


    worksheet["!cols"] =
    columnWidths;


    /*
        ==========================================
        MERGE DATE CELLS
        ==========================================
    */

    worksheet["!merges"] = [];


    let dateStartHour = 0;

    let currentDateKey = null;


    for(let h = 0; h < totalHours; h++){

        const current =
        new Date(timelineStart);

        current.setHours(
            current.getHours() + h
        );


        const dateKey =
        current.getFullYear() +
        "-" +
        current.getMonth() +
        "-" +
        current.getDate();


        if(currentDateKey === null){

            currentDateKey =
            dateKey;

            dateStartHour = h;

        }


        const next =
        new Date(timelineStart);

        next.setHours(
            next.getHours() + h + 1
        );


        const nextDateKey =
        next.getFullYear() +
        "-" +
        next.getMonth() +
        "-" +
        next.getDate();


        if(
            nextDateKey !== dateKey ||
            h === totalHours - 1
        ){

            worksheet["!merges"].push({

                s: {
                    r: 0,
                    c: dateStartHour + 1
                },

                e: {
                    r: 0,
                    c: h + 1
                }

            });


            dateStartHour = h + 1;

            currentDateKey =
            nextDateKey;

        }

    }


    /*
        ==========================================
        HEADER STYLING
        ==========================================
    */

    const headerStyle = {

        font: {
            bold: true,
            sz: 11
        },

        alignment: {
            horizontal: "center",
            vertical: "center"
        },

        border: {

            top: {
                style: "thin"
            },

            bottom: {
                style: "thin"
            },

            left: {
                style: "thin"
            },

            right: {
                style: "thin"
            }

        }

    };


    /*
        DATE HEADER
    */

    for(let c = 0; c <= totalHours; c++){

        const cellAddress =
        XLSX.utils.encode_cell({
            r: 0,
            c: c
        });


        if(!worksheet[cellAddress]){
            continue;
        }


        worksheet[cellAddress].s =
        headerStyle;

    }


    /*
        TIME HEADER
    */

    for(let c = 0; c <= totalHours; c++){

        const cellAddress =
        XLSX.utils.encode_cell({
            r: 1,
            c: c
        });


        if(!worksheet[cellAddress]){
            continue;
        }


        worksheet[cellAddress].s =
        headerStyle;

    }


    /*
        ==========================================
        ACTIVITY ROW FORMATTING
        ==========================================
    */

    for(
        let r = 2;
        r < data.length;
        r++
    ){

        /*
            Activity name
        */

        const activityCell =
        worksheet[
            XLSX.utils.encode_cell({
                r: r,
                c: 0
            })
        ];


        if(activityCell){

            activityCell.s = {

                font: {
                    bold: true
                },

                alignment: {
                    vertical: "center"
                },

                border: {

                    top: {
                        style: "thin"
                    },

                    bottom: {
                        style: "thin"
                    },

                    left: {
                        style: "thin"
                    },

                    right: {
                        style: "thin"
                    }

                }

            };

        }


        /*
            Timeline cells
        */

        for(
            let c = 1;
            c <= totalHours;
            c++
        ){

            const cellAddress =
            XLSX.utils.encode_cell({
                r: r,
                c: c
            });


            if(!worksheet[cellAddress]){

                worksheet[cellAddress] = {
                    v: "",
                    t: "s"
                };

            }


            worksheet[cellAddress].s = {

                alignment: {
                    horizontal: "center",
                    vertical: "center"
                },

                border: {

                    top: {
                        style: "thin"
                    },

                    bottom: {
                        style: "thin"
                    },

                    left: {
                        style: "thin"
                    },

                    right: {
                        style: "thin"
                    }

                }

            };

        }

    }


    /*
        ==========================================
        GANTT BARS
        ==========================================
    */

    schedule.forEach((item, index) => {

        const rowNumber =
        index + 2;


        const activityStart =
        (
            item.start.getTime() -
            timelineStart.getTime()
        ) / 3600000;


        const activityEnd =
        (
            item.end.getTime() -
            timelineStart.getTime()
        ) / 3600000;


        for(let h = 0; h < totalHours; h++){

            if(
                activityStart < h + 1 &&
                activityEnd > h
            ){

                const cellAddress =
                XLSX.utils.encode_cell({

                    r: rowNumber,

                    c: h + 1

                });


                if(
                    worksheet[cellAddress]
                ){

                    worksheet[cellAddress].s = {

    font: {
        bold: true
    },

    fill: {
        patternType: "solid",
        fgColor: {
            rgb: "5B9BD5"
        }
    },

    alignment: {
        horizontal: "center",
        vertical: "center"
    },

    border: {

        top: {
            style: "thin"
        },

        bottom: {
            style: "thin"
        },

        left: {
            style: "thin"
        },

        right: {
            style: "thin"
        }

    }

};

                }

            }

        }

    });


    /*
        ==========================================
        ROW HEIGHTS
        ==========================================
    */

    worksheet["!rows"] = [

        { hpt: 24 },

        { hpt: 22 }

    ];


    for(
        let r = 2;
        r < data.length;
        r++
    ){

        worksheet["!rows"][r] = {
            hpt: 24
        };

    }


    /*
        ==========================================
        FREEZE PANES
        ==========================================
    */

    worksheet["!freeze"] = {

        xSplit: 1,

        ySplit: 2

    };


    /*
        ==========================================
        ADD SHEET
        ==========================================
    */

    XLSX.utils.book_append_sheet(

        workbook,

        worksheet,

        "Gantt Chart"

    );

}

function validateExportData(){

    const unitName =
        document.getElementById("unitName")
        .value
        .trim();

    const workDescription =
        document.getElementById("workDescription")
        .value
        .trim();

    const stopTime =
        document.getElementById("stopTime")
        .value
        .trim();

    let warnings = [];

    /*
        ==========================================
        REMOVE PREVIOUS HIGHLIGHTING
        ==========================================
    */

    document.getElementById("unitName")
        .classList.remove("input-error", "input-success");

    document.getElementById("workDescription")
        .classList.remove("input-error", "input-success");

    document.getElementById("stopTime")
        .classList.remove("input-error", "input-success");


    /*
        ==========================================
        CHECK UNIT NAME
        ==========================================
    */

    if(unitName === ""){

        warnings.push(
            "Please enter Unit Name before exporting."
        );

        document.getElementById("unitName")
            .classList.add("input-error");

    }
    else{

        document.getElementById("unitName")
            .classList.add("input-success");

    }


    /*
        ==========================================
        CHECK WORK DESCRIPTION
        ==========================================
    */

    if(workDescription === ""){

        warnings.push(
            "Please enter Work Description before exporting."
        );

        document.getElementById("workDescription")
            .classList.add("input-error");

    }
    else{

        document.getElementById("workDescription")
            .classList.add("input-success");

    }


    /*
        ==========================================
        CHECK STOPPAGE TIME
        ==========================================
    */

    if(stopTime === ""){

        warnings.push(
            "Please enter Unit Stoppage Time before exporting."
        );

        document.getElementById("stopTime")
            .classList.add("input-error");

    }
    else{

        document.getElementById("stopTime")
            .classList.add("input-success");

    }


    /*
        ==========================================
        CHECK ACTIVITY
        ==========================================
    */

    const activityInputs =
        [...tbody.rows].map(
            row =>
            row.cells[COL_ACTIVITY]
            ?.querySelector("input")
        ).filter(Boolean);

    const hasActivity =
        activityInputs.some(
            input =>
            input.value.trim() !== ""
        );


    if(!hasActivity){

        warnings.push(
            "Please add at least one activity before exporting."
        );

        activityInputs.forEach(
            input => {

                input.classList.remove(
                    "input-success"
                );

                input.classList.add(
                    "input-error"
                );

            }
        );

    }
    else{

        activityInputs.forEach(
            input => {

                input.classList.remove(
                    "input-error"
                );

                if(input.value.trim() !== ""){

                    input.classList.add(
                        "input-success"
                    );

                }

            }
        );

    }


    /*
        ==========================================
        SHOW ALL WARNINGS
        ==========================================
    */

    if(warnings.length > 0){

        showScheduleWarning(
            warnings.join("<br>")
        );

        return false;

    }


    /*
        ==========================================
        EVERYTHING IS READY
        ==========================================
    */

    showScheduleWarning(
        "Ready to export",
        "success"
    );

    return true;

}

function updateInputValidation(){

    const unitName =
        document.getElementById("unitName");

    const workDescription =
        document.getElementById("workDescription");

    const stopTime =
        document.getElementById("stopTime");


    /*
        UNIT NAME
    */

    unitName.classList.remove(
        "input-error",
        "input-success"
    );

    if(unitName.value.trim() !== ""){

        unitName.classList.add(
            "input-success"
        );

    }


    /*
        WORK DESCRIPTION
    */

    workDescription.classList.remove(
        "input-error",
        "input-success"
    );

    if(workDescription.value.trim() !== ""){

        workDescription.classList.add(
            "input-success"
        );

    }


    /*
        STOPPAGE TIME
    */

    stopTime.classList.remove(
        "input-error",
        "input-success"
    );

    if(stopTime.value.trim() !== ""){

        stopTime.classList.add(
            "input-success"
        );

    }


    /*
        ACTIVITY
    */

    const activityInputs =
        [...tbody.rows].map(
            row =>
            row.cells[COL_ACTIVITY]
            ?.querySelector("input")
        ).filter(Boolean);

    activityInputs.forEach(
        input => {

            input.classList.remove(
                "input-error",
                "input-success"
            );

            if(input.value.trim() !== ""){

                input.classList.add(
                    "input-success"
                );

            }

        }
    );

}

async function exportExcelJS(){

    if(!validateExportData()){

        return;

    }

    const workbook =
    new ExcelJS.Workbook();

    workbook.creator =
    "Tentative Revival Plan Generator";

    workbook.created =
    new Date();


    /*
        ==========================================
        BASIC INFORMATION
        ==========================================
    */

    const unitName =
    document
    .getElementById("unitName")
    .value
    .trim();

    const workDescription =
    document
    .getElementById("workDescription")
    .value
    .trim();

    const stopValue =
    document
    .getElementById("stopTime")
    .value;


    /*
        ==========================================
        REVIVAL PLAN SHEET
        ==========================================
    */

    const sheet =
    workbook.addWorksheet(
        "Revival Plan"
    );


    /*
        ==========================================
        PAGE SETUP
        ==========================================
    */

    sheet.pageSetup = {

        orientation: "landscape",

        paperSize: 9,

        fitToPage: true,

        fitToWidth: 1,

        fitToHeight: 0,

        horizontalCentered: true

    };


    sheet.pageMargins = {

        left: 0.25,

        right: 0.25,

        top: 0.5,

        bottom: 0.5,

        header: 0.2,

        footer: 0.2

    };


    /*
        ==========================================
        TITLE
        ==========================================
    */

    sheet.mergeCells(
        "A1:H1"
    );

    const title =
    sheet.getCell("A1");

    title.value =
    "TENTATIVE REVIVAL PLAN";

    title.font = {

        name: "Calibri",

        size: 18,

        bold: true

    };

    title.alignment = {

        horizontal: "center",

        vertical: "middle"

    };

    sheet.getRow(1).height =
    32;


    /*
        ==========================================
        INFORMATION PANEL
        ==========================================
    */

    sheet.mergeCells("A3:B3");
sheet.mergeCells("A4:B4");
sheet.mergeCells("A5:B5");

sheet.mergeCells("C3:H3");
sheet.mergeCells("C4:H4");
sheet.mergeCells("C5:H5");


    sheet.getCell("A3").value = "Unit Name";
sheet.getCell("A4").value = "Work Description";
sheet.getCell("A5").value = "Unit Stoppage Time";


   sheet.getCell("C3").value = unitName || "-";
sheet.getCell("C4").value = workDescription || "-";


    if(stopValue){

        const [datePart, timePart] =
stopValue.split("T");

const [year, month, day] =
datePart.split("-").map(Number);

const [hours, minutes] =
timePart.split(":").map(Number);

sheet.getCell("C5").value =
new Date(
    Date.UTC(
        year,
        month - 1,
        day,
        hours,
        minutes
    )
);

        sheet.getCell("C5").numFmt =
        "dd-mm-yyyy hh:mm";

    }
    else{

        sheet.getCell("C5").value =
        "-";

    }


    /*
        Information labels
    */

    ["A3","A4","A5"].forEach(
        address => {

            const cell =
            sheet.getCell(address);

            cell.font = {

                bold: true

            };

            cell.alignment = {

                vertical: "middle"

            };

        }
    );


    /*
        Information values
    */

    ["C3","C4","C5"].forEach(
    address => {

        const cell =
        sheet.getCell(address);

        cell.alignment = {

            horizontal: "left",

            vertical: "middle",

            wrapText: true

        };

    }
);


    /*
        Information panel borders
    */

    for(
        let r = 3;
        r <= 5;
        r++
    ){

        for(
            let c = 1;
            c <= 8;
            c++
        ){

            sheet.getCell(
                r,
                c
            ).border = {

                top: {
                    style: "thin"
                },

                bottom: {
                    style: "thin"
                },

                left: {
                    style: "thin"
                },

                right: {
                    style: "thin"
                }

            };

        }

        sheet.getRow(r).height =
        24;

    }


    /*
        ==========================================
        ACTIVITY TABLE HEADER
        ==========================================
    */

    const headerRow =
    sheet.getRow(7);


    headerRow.values = [

        "Sl",

        "Activity",

        "Duration (hrs)",

        "Dependency",

        "Relationship",

        "Lead / Lag (hrs)",

        "Start",

        "End"

    ];


    headerRow.height =
    28;


    headerRow.eachCell(
        cell => {

            cell.font = {

                bold: true,

                size: 11

            };

            cell.alignment = {

                horizontal: "center",

                vertical: "middle",

                wrapText: true

            };

            cell.border = {

                top: {
                    style: "thin"
                },

                bottom: {
                    style: "thin"
                },

                left: {
                    style: "thin"
                },

                right: {
                    style: "thin"
                }

            };

        }
    );


    /*
        ==========================================
        ACTIVITY ID MAP
        ==========================================
    */

    const activityMap =
    new Map();


    [...tbody.rows].forEach(
        row => {

            const input =
            row.cells[
                COL_ACTIVITY
            ].querySelector("input");


            if(!input){
                return;
            }


            const activity =
            input.value.trim();


            if(activity === ""){
                return;
            }


            activityMap.set(

                row.dataset.activityId,

                activity

            );

        }
    );


    /*
        ==========================================
        ACTIVITY DATA
        ==========================================
    */

    schedule.forEach(
        (item,index) => {

            const row =
            item.row;


            /*
                Dependency
            */

            const dependencySelect =
            row.cells[
                COL_DEPENDENCY
            ].querySelector(
                ".dependency"
            );


            const dependencyId =
            dependencySelect
            ? dependencySelect.value
            : "";


            let dependencyName =
            "None";


            if(
                dependencyId !== ""
            ){

                dependencyName =
                activityMap.get(
                    dependencyId
                ) || "Unknown";

            }


            /*
                Relationship
            */

            const relationshipSelect =
            row.cells[
                COL_RELATIONSHIP
            ].querySelector(
                ".relationship"
            );


            const relationship =
            relationshipSelect &&
            relationshipSelect.style.display !== "none"

                ? relationshipSelect.value

                : "";


            /*
                Lead / Lag
            */

            const leadLagInput =
            row.cells[
                COL_RELATIONSHIP
            ].querySelector(
                ".lead-lag"
            );


            const leadLag =
            leadLagInput
            ? parseFloat(
                leadLagInput.value
            ) || 0
            : 0;


            /*
                Add row
            */

            const excelRow =
            sheet.addRow([

                index + 1,

                item.activity,

                item.duration,

                dependencyName,

                relationship,

                leadLag,

                item.start,

                item.end

            ]);


            /*
                Date formats
            */

            excelRow.getCell(7).numFmt =
            "dd-mm-yyyy hh:mm";

            excelRow.getCell(8).numFmt =
            "dd-mm-yyyy hh:mm";


            /*
                Row formatting
            */

            excelRow.height =
            24;


            excelRow.eachCell(
                cell => {

                    cell.alignment = {

                        vertical: "middle"

                    };

                    cell.border = {

                        top: {
                            style: "thin"
                        },

                        bottom: {
                            style: "thin"
                        },

                        left: {
                            style: "thin"
                        },

                        right: {
                            style: "thin"
                        }

                    };

                }
            );


            /*
                Activity column
            */

            excelRow.getCell(2)
            .alignment = {

                vertical: "middle",

                wrapText: true

            };


            /*
                Center numeric / relationship columns
            */

            [1,3,4,5,6,7,8].forEach(
                column => {

                    excelRow
                    .getCell(column)
                    .alignment = {

                        horizontal: "center",

                        vertical: "middle",

                        wrapText: true

                    };

                }
            );


            /*
                Alternate row shading
            */

            if(index % 2 === 1){

                excelRow.eachCell(
                    cell => {

                        cell.fill = {

                            type: "pattern",

                            pattern: "solid",

                            fgColor: {

                                argb:
                                "FFF2F2F2"

                            }

                        };

                    }
                );

            }

        }
    );


    /*
        ==========================================
        TOTAL / SUMMARY ROW
        ==========================================
    */

    const summaryRow =
    sheet.addRow([]);


    summaryRow.getCell(1).value =
    "TOTAL";


    summaryRow.getCell(2).value =
    schedule.length +
    " Activities";


    const totalDuration =
    schedule.reduce(
        (sum,item) =>
        sum + item.duration,
        0
    );


    summaryRow.getCell(3).value =
    totalDuration;


    summaryRow.font = {

        bold: true

    };


    summaryRow.height =
    26;


    summaryRow.eachCell(
        cell => {

            cell.border = {

                top: {
                    style: "thin"
                },

                bottom: {
                    style: "thin"
                },

                left: {
                    style: "thin"
                },

                right: {
                    style: "thin"
                }

            };

            cell.alignment = {

                horizontal: "center",

                vertical: "middle"

            };

        }
    );


    /*
        ==========================================
        COLUMN WIDTHS
        ==========================================
    */

    sheet.getColumn(1).width =
    7;

    sheet.getColumn(2).width =
    42;

    sheet.getColumn(3).width =
    15;

    sheet.getColumn(4).width =
    32;

    sheet.getColumn(5).width =
    16;

    sheet.getColumn(6).width =
    17;

    sheet.getColumn(7).width =
    22;

    sheet.getColumn(8).width =
    22;

sheet.getColumn(4).hidden = true; // Dependency
sheet.getColumn(5).hidden = true; // Relationship
sheet.getColumn(6).hidden = true; // Lead / Lag


    /*
        ==========================================
        AUTO FILTER
        ==========================================
    */

    sheet.autoFilter = {

        from: "A7",

        to:
        "H" +
        (7 + schedule.length)

    };


    /*
        ==========================================
        FREEZE
        ==========================================
    */

    sheet.views = [

        {

            state: "frozen",

            ySplit: 7

        }

    ];


    /*
        ==========================================
        FOOTER
        ==========================================
    */

    sheet.headerFooter.oddFooter =
    "&CPage &P of &N";


    /*
        ==========================================
        GANTT SHEET
        ==========================================
    */

    createExcelJSGantt(
        workbook
    );


    /*
        ==========================================
        FILE NAME
        ==========================================
    */

    const safeUnitName =
    unitName
    .replace(
        /[\\/:*?"<>|]/g,
        "_"
    )
    ||
    "Unit";


    const fileName =
    "Revival_Plan_" +
    safeUnitName +
    ".xlsx";


    /*
        ==========================================
        EXPORT
        ==========================================
    */

    const buffer =
    await workbook.xlsx.writeBuffer();


    const blob =
    new Blob(
        [buffer],
        {
            type:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        }
    );


    const url =
    URL.createObjectURL(blob);


    const link =
    document.createElement("a");

    link.href =
    url;

    link.download =
    fileName;

    document.body.appendChild(
        link
    );

    link.click();

    document.body.removeChild(
        link
    );

    URL.revokeObjectURL(
        url
    );

}

function createExcelJSGantt(workbook){

    if(schedule.length === 0){
        return;
    }

    const stopValue =
    document.getElementById("stopTime").value;

    if(stopValue === ""){
        return;
    }

    const stopTime =
    new Date(stopValue);


    /*
        ==========================================
        TIMELINE
        15 MINUTE RESOLUTION
        ==========================================
    */

    const timelineStart =
    new Date(stopTime);


    const latestEndTime =
    Math.max(
        ...schedule.map(
            item => item.end.getTime()
        )
    );


    const intervalMinutes = 15;

    const intervalMs =
    intervalMinutes * 60 * 1000;


    const totalIntervals =
    Math.ceil(
        (
            latestEndTime -
            timelineStart.getTime()
        ) / intervalMs
    );


    /*
        ==========================================
        CREATE SHEET
        ==========================================
    */

    const sheet =
    workbook.addWorksheet(
        "Gantt Chart"
    );


    /*
        ==========================================
        TITLE
        ==========================================
    */

    sheet.mergeCells(
        1,
        1,
        1,
        totalIntervals + 1
    );


    const title =
    sheet.getCell(1,1);

    title.value =
    "REVIVAL TIMELINE";

    title.font = {
        bold: true,
        size: 16
    };

    title.alignment = {
        horizontal: "center",
        vertical: "middle"
    };

    sheet.getRow(1).height = 28;


    /*
        ==========================================
        DATE HEADER
        ==========================================
    */

    let dateStartColumn = 2;

    let currentDateKey = null;


    for(
        let i = 0;
        i < totalIntervals;
        i++
    ){

        const current =
        new Date(
            timelineStart.getTime() +
            i * intervalMs
        );


        const dateKey =
        current.getFullYear() +
        "-" +
        current.getMonth() +
        "-" +
        current.getDate();


        if(currentDateKey === null){

            currentDateKey =
            dateKey;

        }


        const next =
        new Date(
            current.getTime() +
            intervalMs
        );


        const nextDateKey =
        next.getFullYear() +
        "-" +
        next.getMonth() +
        "-" +
        next.getDate();


        if(
            nextDateKey !== dateKey ||
            i === totalIntervals - 1
        ){

            const startColumn =
            dateStartColumn;

            const endColumn =
            i + 2;


            /*
                Merge date cells
            */

            sheet.mergeCells(
                2,
                startColumn,
                2,
                endColumn
            );


            const dateCell =
            sheet.getCell(
                2,
                startColumn
            );


            dateCell.value =
            String(
                current.getDate()
            ).padStart(2,"0") +
            "-" +
            String(
                current.getMonth() + 1
            ).padStart(2,"0") +
            "-" +
            current.getFullYear();


            dateCell.alignment = {

                horizontal: "center",

                vertical: "middle"

            };


            dateCell.font = {

                bold: true

            };


            dateStartColumn =
            i + 3;

            currentDateKey =
            nextDateKey;

        }

    }


    /*
        ==========================================
        HEADER LABELS
        ==========================================
    */

    sheet.getCell(
        2,
        1
    ).value =
    "Timeline";


    sheet.getCell(
        3,
        1
    ).value =
    "Activity";


    /*
        ==========================================
        15 MINUTE TIME HEADER
        ==========================================
    */

    for(
        let i = 0;
        i < totalIntervals;
        i++
    ){

        const current =
        new Date(
            timelineStart.getTime() +
            i * intervalMs
        );


        const cell =
        sheet.getCell(
            3,
            i + 2
        );


        cell.value =
        String(
            current.getHours()
        ).padStart(2,"0") +
        ":" +
        String(
            current.getMinutes()
        ).padStart(2,"0");


        cell.alignment = {

            horizontal: "center",

            vertical: "middle"

        };

    }


    /*
        ==========================================
        HEADER STYLE
        ==========================================
    */

    for(
        let r = 2;
        r <= 3;
        r++
    ){

        sheet.getRow(r).height = 22;


        for(
            let c = 1;
            c <= totalIntervals + 1;
            c++
        ){

            const cell =
            sheet.getCell(r,c);


            cell.font = {
                bold: true
            };


            cell.alignment = {

                horizontal: "center",

                vertical: "middle"

            };


            cell.border = {

                top: {
                    style: "thin"
                },

                bottom: {
                    style: "thin"
                },

                left: {
                    style: "thin"
                },

                right: {
                    style: "thin"
                }

            };

        }

    }


    /*
        ==========================================
        ACTIVITY ROWS
        ==========================================
    */

    schedule.forEach(
        (item,index) => {

            const rowNumber =
            index + 4;


            /*
                Activity name
            */

            const activityCell =
            sheet.getCell(
                rowNumber,
                1
            );


            activityCell.value =
            item.activity;


            activityCell.font = {

                bold: true

            };


            activityCell.alignment = {

                vertical: "middle"

            };


            /*
                Activity start/end
            */

            const activityStart =
            item.start.getTime();


            const activityEnd =
            item.end.getTime();


            /*
                ==================================
                TIMELINE CELLS
                ==================================
            */

            for(
                let i = 0;
                i < totalIntervals;
                i++
            ){

                const cellStart =
                timelineStart.getTime() +
                i * intervalMs;


                const cellEnd =
                cellStart +
                intervalMs;


                const cell =
                sheet.getCell(
                    rowNumber,
                    i + 2
                );


                /*
                    Grid
                */

                cell.border = {

                    top: {
                        style: "thin"
                    },

                    bottom: {
                        style: "thin"
                    },

                    left: {
                        style: "thin"
                    },

                    right: {
                        style: "thin"
                    }

                };


                /*
                    Alignment
                */

                cell.alignment = {

                    horizontal: "center",

                    vertical: "middle"

                };


                /*
                    Activity occupies
                    this 15-minute interval
                */

                if(
                    activityStart < cellEnd &&
                    activityEnd > cellStart
                ){

                    cell.fill = {

                        type: "pattern",

                        pattern: "solid",

                        fgColor: {
                            argb: "FF5B9BD5"
                        }

                    };


                    cell.font = {

                        bold: true,

                        color: {
                            argb: "FFFFFFFF"
                        }

                    };

                }

            }


            /*
                ==================================
                PUT DURATION AT BAR CENTRE
                ==================================
            */

            const durationIntervals =
            (
                activityEnd -
                activityStart
            ) / intervalMs;


            const middleTime =
            activityStart +
            (
                activityEnd -
                activityStart
            ) / 2;


            const middleColumn =
            Math.floor(
                (
                    middleTime -
                    timelineStart.getTime()
                ) / intervalMs
            ) + 2;


            if(
                middleColumn >= 2 &&
                middleColumn <= totalIntervals + 1
            ){

                const durationCell =
                sheet.getCell(
                    rowNumber,
                    middleColumn
                );


                durationCell.value =
                item.duration +
                " hrs";


                durationCell.font = {

                    bold: true,

                    color: {
                        argb: "FFFFFFFF"
                    }

                };

            }


            sheet.getRow(
                rowNumber
            ).height = 24;

        }
    );


    /*
        ==========================================
        COLUMN WIDTHS
        ==========================================
    */

    sheet.getColumn(1).width =
    42;


    /*
        15 minute cell =
        1/4 of previous 1-hour cell
    */

    for(
        let col = 2;
        col <= totalIntervals + 1;
        col++
    ){

        sheet.getColumn(col).width =
        5;

    }


    /*
        ==========================================
        FREEZE PANES
        ==========================================
    */

    sheet.views = [

        {

            state: "frozen",

            xSplit: 1,

            ySplit: 3

        }

    ];

}

function exportPDF(){

    if(!validateExportData()){

        return;

    }

    const {
        jsPDF
    } = window.jspdf;


    const doc =
    new jsPDF({

        orientation: "landscape",

        unit: "mm",

        format: "a4"

    });


    /*
        ==========================================
        BASIC INFORMATION
        ==========================================
    */

    const unitName =
    document
    .getElementById("unitName")
    .value
    .trim();


    const workDescription =
    document
    .getElementById("workDescription")
    .value
    .trim();


    const stopValue =
    document
    .getElementById("stopTime")
    .value;


    /*
        ==========================================
        PAGE 1
        REVIVAL PLAN
        ==========================================
    */

    doc.setFontSize(18);

    doc.setFont(
        "helvetica",
        "bold"
    );

    doc.text(
        "TENTATIVE REVIVAL PLAN",
        148,
        15,
        {
            align: "center"
        }
    );


    /*
        INFORMATION
        ==========================================
    */

    const infoY = 25;


    doc.setFontSize(10);

    doc.setFont(
        "helvetica",
        "bold"
    );

    doc.text(
        "Unit Name:",
        15,
        infoY
    );

    doc.text(
        "Work Description:",
        15,
        infoY + 7
    );

    doc.text(
        "Unit Stoppage Time:",
        15,
        infoY + 14
    );


    doc.setFont(
        "helvetica",
        "normal"
    );


    doc.text(
        unitName || "-",
        55,
        infoY
    );


    doc.text(
        workDescription || "-",
        55,
        infoY + 7
    );


    let formattedStopTime = "-";


    if(stopValue){

        const date =
        new Date(stopValue);


        formattedStopTime =
        String(
            date.getDate()
        ).padStart(2,"0") +
        "-" +
        String(
            date.getMonth() + 1
        ).padStart(2,"0") +
        "-" +
        date.getFullYear() +
        " " +
        String(
            date.getHours()
        ).padStart(2,"0") +
        ":" +
        String(
            date.getMinutes()
        ).padStart(2,"0");

    }


    doc.text(
        formattedStopTime,
        55,
        infoY + 14
    );


    /*
        ==========================================
        ACTIVITY TABLE
        ==========================================
    */

    const tableData =
    schedule.map(
        (item,index) => {

            return [

                index + 1,

                item.activity,

                item.duration,

                formatDate(item.start),

                formatDate(item.end)

            ];

        }
    );


    doc.autoTable({

    startY: 45,

    head: [[

        "Sl",

        "Activity",

        "Duration (hrs)",

        "Start",

        "End"

    ]],

    body: tableData,

    theme: "grid",


    /*
        ==========================================
        TABLE STYLE
        ==========================================
    */

    styles: {

        font: "helvetica",

        fontSize: 9,

        cellPadding: 3,

        valign: "middle",

        lineColor: [180, 180, 180],

        lineWidth: 0.3

    },


    /*
        ==========================================
        HEADER STYLE
        ==========================================
    */

    headStyles: {

    fontStyle: "bold",

    halign: "center",

    valign: "middle",

    fillColor: [217, 234, 247],

    textColor: [0, 0, 0],

    lineColor: [180, 180, 180],

    lineWidth: 0.3

},


    /*
        ==========================================
        COLUMN SETTINGS
        ==========================================
    */

    columnStyles: {

        0: {

            halign: "center",

            cellWidth: 12

        },

        1: {

            cellWidth: 105

        },

        2: {

            halign: "center",

            cellWidth: 28

        },

        3: {

            halign: "center",

            cellWidth: 45

        },

        4: {

            halign: "center",

            cellWidth: 45

        }

    }

});


   /*
    ==========================================
    PAGE 2
    GANTT CHART
    ==========================================
*/

/*
    ==========================================
    SPLIT GANTT CHART
    ==========================================
*/

const HOURS_PER_PAGE = 24;

const pageWidth = 297;
const pageHeight = 210;

const leftMargin = 12;
const rightMargin = 8;
const topMargin = 30;

const activityWidth = 68;

const timelineStart =
new Date(stopValue);

timelineStart.setMinutes(
    0,
    0,
    0
);


/*
    ==========================================
    FIND LATEST ACTIVITY END
    ==========================================
*/

let latestEnd =
new Date(
    timelineStart
);


schedule.forEach(
    item => {

        if(
            item.end >
            latestEnd
        ){

            latestEnd =
            new Date(
                item.end
            );

        }

    }
);


/*
    ==========================================
    TOTAL TIMELINE HOURS
    ==========================================
*/

const totalHours =
Math.max(

    1,

    Math.ceil(

        (
            latestEnd.getTime() -
            timelineStart.getTime()

        ) / 3600000

    )

);


/*
    Number of Gantt pages required
*/

const totalParts =
Math.ceil(
    totalHours /
    HOURS_PER_PAGE
);


/*
    ==========================================
    CREATE EACH GANTT PAGE
    ==========================================
*/

for(
    let part = 0;
    part < totalParts;
    part++
){

    /*
        ======================================
        NEW PAGE
        ======================================
    */

    doc.addPage();


    /*
        ======================================
        PAGE TIMELINE RANGE
        ======================================
    */

    const pageStartHour =
    part *
    HOURS_PER_PAGE;


    const pageEndHour =
    Math.min(

        pageStartHour +
        HOURS_PER_PAGE,

        totalHours

    );


    const pageHours =
    pageEndHour -
    pageStartHour;


    const pageTimelineStart =
    new Date(
        timelineStart
    );


    pageTimelineStart.setHours(

        pageTimelineStart.getHours() +
        pageStartHour

    );


    const pageTimelineEnd =
    new Date(
        timelineStart
    );


    pageTimelineEnd.setHours(

        pageTimelineEnd.getHours() +
        pageEndHour

    );


    /*
        ======================================
        PAGE TITLE
        ======================================
    */

    doc.setFontSize(16);

    doc.setFont(
        "helvetica",
        "bold"
    );


    doc.text(
        "REVIVAL TIMELINE — PART " +
        (part + 1),

        148,

        15,

        {
            align: "center"
        }

    );


    /*
        ======================================
        TIMELINE RANGE
        ======================================
    */

    doc.setFontSize(8);

    doc.setFont(
        "helvetica",
        "normal"
    );


    doc.text(

        formatDate(
            pageTimelineStart
        ) +
        "  -  " +
        formatDate(
            pageTimelineEnd
        ),

        148,

        22,

        {
            align: "center"
        }

    );


    /*
        ======================================
        GANTT DIMENSIONS
        ======================================
    */

    const timelineWidth =
    pageWidth -
    leftMargin -
    rightMargin -
    activityWidth;


    const hourWidth =
    timelineWidth /
    pageHours;


    const headerY =
    topMargin;


    const headerHeight =
    12;


    const rowHeight =
    10;


    /*
        ======================================
        ACTIVITY HEADER
        ======================================
    */

    doc.setFillColor(
        230,
        230,
        230
    );


    doc.setDrawColor(
        180,
        180,
        180
    );


    doc.rect(

        leftMargin,

        headerY,

        activityWidth,

        headerHeight,

        "FD"

    );


    doc.setFontSize(8);

    doc.setFont(
        "helvetica",
        "bold"
    );


    doc.setTextColor(
        0,
        0,
        0
    );


    doc.text(

        "Activity",

        leftMargin +
        activityWidth / 2,

        headerY + 7.5,

        {
            align: "center"
        }

    );


    /*
        ======================================
        HOUR HEADER
        ======================================
    */

    for(
        let h = 0;
        h < pageHours;
        h++
    ){

        const x =
        leftMargin +
        activityWidth +
        h *
        hourWidth;


        /*
            Header background
        */

        doc.setFillColor(
            230,
            230,
            230
        );


        doc.setDrawColor(
            180,
            180,
            180
        );


        doc.rect(

            x,

            headerY,

            hourWidth,

            headerHeight,

            "FD"

        );


        /*
            Actual time
        */

        const time =
        new Date(
            pageTimelineStart
        );


        time.setHours(

            time.getHours() +
            h

        );


        const timeText =
        String(
            time.getHours()
        ).padStart(2,"0") +
        ":00";


        doc.setFontSize(7);

        doc.setTextColor(
            0,
            0,
            0
        );


        doc.text(

            timeText,

            x +
            hourWidth / 2,

            headerY + 7.5,

            {
                align: "center"
            }

        );

    }


    /*
        ======================================
        DATE LABELS
        ======================================
    */

    let previousDate = "";


    doc.setFontSize(7);

    doc.setFont(
        "helvetica",
        "bold"
    );


    for(
        let h = 0;
        h < pageHours;
        h++
    ){

        const time =
        new Date(
            pageTimelineStart
        );


        time.setHours(

            time.getHours() +
            h

        );


        const dateText =
        String(
            time.getDate()
        ).padStart(2,"0") +
        "-" +
        String(
            time.getMonth() + 1
        ).padStart(2,"0") +
        "-" +
        time.getFullYear();


        if(
            dateText !==
            previousDate
        ){

            const x =
            leftMargin +
            activityWidth +
            h *
            hourWidth;


            doc.text(

                dateText,

                x,

                headerY - 3

            );


            previousDate =
            dateText;

        }

    }


    /*
        ======================================
        ACTIVITY ROWS
        ======================================
    */

    schedule.forEach(
        (item,index) => {

            const y =
            headerY +
            headerHeight +
            index *
            rowHeight;


            /*
                ==================================
                ACTIVITY NAME CELL
                ==================================
            */

            doc.setFillColor(
                248,
                248,
                248
            );


            doc.setDrawColor(
                210,
                210,
                210
            );


            doc.rect(

                leftMargin,

                y,

                activityWidth,

                rowHeight,

                "FD"

            );


            doc.setFontSize(7);

            doc.setFont(
                "helvetica",
                "normal"
            );


            doc.setTextColor(
                0,
                0,
                0
            );


            doc.text(

                item.activity,

                leftMargin + 2,

                y + 6.5,

                {
                    maxWidth:
                    activityWidth - 4
                }

            );


            /*
                ==================================
                TIMELINE GRID
                ==================================
            */

            for(
                let h = 0;
                h < pageHours;
                h++
            ){

                const x =
                leftMargin +
                activityWidth +
                h *
                hourWidth;


                doc.setFillColor(
                    255,
                    255,
                    255
                );


                doc.setDrawColor(
                    220,
                    220,
                    220
                );


                doc.rect(

                    x,

                    y,

                    hourWidth,

                    rowHeight,

                    "FD"

                );

            }


            /*
                ==================================
                MIDNIGHT SEPARATOR
                ==================================
            */

            for(
                let h = 0;
                h <= pageHours;
                h++
            ){

                const time =
                new Date(
                    pageTimelineStart
                );


                time.setHours(

                    time.getHours() +
                    h

                );


                if(
                    time.getHours() === 0
                ){

                    const x =
                    leftMargin +
                    activityWidth +
                    h *
                    hourWidth;


                    doc.setDrawColor(
                        100,
                        100,
                        100
                    );


                    doc.setLineWidth(
                        0.6
                    );


                    doc.line(

                        x,

                        headerY,

                        x,

                        headerY +
                        headerHeight +
                        schedule.length *
                        rowHeight

                    );

                }

            }


            /*
                ==================================
                ACTIVITY BAR
                ==================================
            */

            const activityStartHour =

            (
                item.start.getTime() -
                timelineStart.getTime()
            ) / 3600000;


            const activityEndHour =

            (
                item.end.getTime() -
                timelineStart.getTime()
            ) / 3600000;


            /*
                Position relative to
                current page
            */

            const relativeStart =

            activityStartHour -
            pageStartHour;


            const relativeEnd =

            activityEndHour -
            pageStartHour;


            /*
                Skip if activity is completely
                outside this page.
            */

            if(
                relativeEnd <= 0 ||
                relativeStart >= pageHours
            ){

                return;

            }


            /*
                Clip activity to page
            */

            const visibleStart =
            Math.max(
                relativeStart,
                0
            );


            const visibleEnd =
            Math.min(
                relativeEnd,
                pageHours
            );


            const visibleDuration =
            visibleEnd -
            visibleStart;


            const barX =
            leftMargin +
            activityWidth +
            visibleStart *
            hourWidth;


            const barWidth =
            visibleDuration *
            hourWidth;


            /*
                ==================================
                BAR
                ==================================
            */

            doc.setFillColor(
                70,
                130,
                180
            );


            doc.setDrawColor(
                50,
                100,
                150
            );


            doc.setLineWidth(
                0.3
            );


            doc.roundedRect(

                barX,

                y + 1.5,

                Math.max(
                    barWidth,
                    1
                ),

                rowHeight - 3,

                1.2,

                1.2,

                "FD"

            );


            /*
                ==================================
                DURATION TEXT
                ==================================
            */

            /*
                Show duration only when the
                complete activity fits on
                this page.
            */

            if(

                activityStartHour >=
                pageStartHour &&

                activityEndHour <=
                pageEndHour &&

                barWidth >= 16

            ){

                doc.setFontSize(
                    6.5
                );


                doc.setFont(
                    "helvetica",
                    "bold"
                );


                doc.setTextColor(
                    255,
                    255,
                    255
                );


                doc.text(

                    item.duration +
                    " hrs",

                    barX +
                    barWidth / 2,

                    y + 6.5,

                    {
                        align:
                        "center"
                    }

                );


                doc.setTextColor(
                    0,
                    0,
                    0
                );

            }

        }
    );


    /*
        ======================================
        CONTINUATION INDICATOR
        ======================================
    */

    doc.setFontSize(7);

    doc.setFont(
        "helvetica",
        "italic"
    );


    if(
        part <
        totalParts - 1
    ){

        doc.text(

            "Continued on next page →",

            pageWidth -
            rightMargin,

            190,

            {
                align: "right"
            }

        );

    }


    /*
        ======================================
        PLAN SUMMARY
        ======================================
    */

    const summaryY =
    headerY +
    headerHeight +
    schedule.length *
    rowHeight +
    8;


    /*
        Only display summary on
        the final Gantt page.
    */

    if(
        part ===
        totalParts - 1
    ){

        const firstActivity =
        schedule[0];


        const lastActivity =
        schedule[
            schedule.length - 1
        ];


        doc.setFontSize(7);

        doc.setFont(
            "helvetica",
            "normal"
        );


        doc.text(

            "Plan Start: " +
            formatDate(
                firstActivity.start
            ),

            leftMargin,

            summaryY

        );


        doc.text(

            "Plan Completion: " +
            formatDate(
                lastActivity.end
            ),

            leftMargin + 75,

            summaryY

        );


        doc.text(

            "Total Activities: " +
            schedule.length,

            leftMargin + 170,

            summaryY

        );

    }

}

    /*
        ==========================================
        FOOTER
        ==========================================
    */

    const pageCount =
    doc.internal.getNumberOfPages();


    for(
        let i = 1;
        i <= pageCount;
        i++
    ){

        doc.setPage(i);

        doc.setFontSize(8);

        doc.setFont(
            "helvetica",
            "normal"
        );


        doc.text(
            "Tentative Revival Plan",
            15,
            202
        );


        doc.text(
            "Page " +
            i +
            " of " +
            pageCount,
            282,
            202,
            {
                align: "right"
            }
        );

    }


    /*
        ==========================================
        SAVE
        ==========================================
    */

    const safeUnitName =
    unitName
    .replace(
        /[\\/:*?"<>|]/g,
        "_"
    )
    ||
    "Unit";


    doc.save(
        "Revival_Plan_" +
        safeUnitName +
        ".pdf"
    );

}

function ensureBlankRow(){

    // If there are no rows, create the first blank row.
    if(tbody.rows.length === 0){

        addActivity("", "");

        return;

    }

    // Get the last row.
    const lastRow = tbody.lastElementChild;

    // Get the activity entered in the last row.
    const activity = lastRow.cells[COL_ACTIVITY]
        .querySelector("input")
        .value
        .trim();

    // If the last row has an activity,
    // create one new blank row.
    if(activity !== ""){

        addActivity("", "");

    }

}

ensureBlankRow();

document
.getElementById("stopTime")
.addEventListener("change",()=>{

    try{

        updateSchedule();

    }

    catch(e){}

});

document
.getElementById("unitName")
.addEventListener(
    "input",
    updateInputValidation
);

document
.getElementById("workDescription")
.addEventListener(
    "input",
    updateInputValidation
);

document
.getElementById("stopTime")
.addEventListener(
    "input",
    updateInputValidation
);

document
.getElementById("exportPDF")
.addEventListener(
    "click",
    exportPDF
);