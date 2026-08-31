import FullCalendar from "@fullcalendar/react";

import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

import {
    getGroupColor
} from "../../../utils/colors";




export default function PlanningCalendar({

    events = [],

    onEventDrop,

    onEventResize,

    onEventClick,

    editable = true,

    initialDate

}) {

    const formatHours = (value) => Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
    const formatDate = (value) => value
        ? new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value))
        : "";

    const renderEventContent = (info) => {
        const progress = info.event.extendedProps?.moduleProgress;
        const container = document.createElement("div");
        const title = document.createElement("div");
        title.textContent = info.event.title;
        title.style.fontWeight = "700";
        container.appendChild(title);

        if (progress) {
            const details = document.createElement("small");
            details.style.display = "block";
            details.style.opacity = "0.95";
            details.textContent = progress.termine
                ? `Terminé · 0 h restante${progress.termineLe ? ` · ${formatDate(progress.termineLe)}` : ""}`
                : `Total ${formatHours(progress.heuresPrevues)} h · Réalisé ${formatHours(progress.heuresRealisees)} h · Reste ${formatHours(progress.heuresRestantes)} h`;
            container.appendChild(details);
        }

        return { domNodes: [container] };
    };



    /*
    ==========================================
    COULEUR PAR GROUPE
    ==========================================
    */


    const groupColors = {};

    let colorIndex = 0;



    events.forEach(event=>{


        const groupId =
        event.extendedProps?.groupe?._id
        ||
        event.extendedProps?.groupe;



        if(
            groupId &&
            !groupColors[groupId]
        ){

            groupColors[groupId] =
            getGroupColor(colorIndex);


            colorIndex++;

        }


    });






    /*
    ==========================================
    FORMAT EVENTS
    ==========================================
    */


    const formattedEvents = events.map(event=>{


        const groupId =
        event.extendedProps?.groupe?._id
        ||
        event.extendedProps?.groupe;



        const groupColor =
        groupColors[groupId]
        ||
        "#64748b";


        const etat =
        event.extendedProps?.etat;


        const color =
        etat === "REALISEE"
        ?
        "#237a57"
        :
        etat === "ANNULEE"
        ?
        "#94a3b8"
        :
        groupColor;



        return {

            ...event,


            backgroundColor:color,


            borderColor:color,


            textColor:"#ffffff",

            classNames:[
                `planning-event-${String(etat || "PLANIFIEE").toLowerCase()}`
            ]


        };


    });








return (

<div className="planning-calendar">



<FullCalendar



plugins={[

dayGridPlugin,

timeGridPlugin,

interactionPlugin

]}





// Vue planning académique

initialView="timeGridWeek"

initialDate={initialDate}





// semaine commence lundi

firstDay={1}






// horaires CMC

slotMinTime="08:30:00"


slotMaxTime="18:30:00"






// affichage demi-heure

slotDuration="00:30:00"


slotLabelInterval="00:30"






// séance fixe 2h30

snapDuration="00:30:00"







// cacher dimanche

hiddenDays={[0]}







allDaySlot={false}





height="auto"





expandRows={true}





nowIndicator={true}







headerToolbar={

{

left:

"prev,next today",


center:

"title",


right:

"timeGridDay,timeGridWeek,dayGridMonth"

}

}







events={formattedEvents}

eventContent={renderEventContent}







editable={editable}


eventStartEditable={editable}


eventDurationEditable={editable}








eventDrop={(info)=>{


    if(onEventDrop){

        onEventDrop(info);

    }


}}








eventResize={(info)=>{


    if(onEventResize){

        onEventResize(info);

    }


}}







eventClick={(info)=>{


    if(onEventClick){

        onEventClick(info);

    }


}}









eventDisplay="block"








eventTimeFormat={{

hour:"2-digit",

minute:"2-digit",

hour12:false

}}









slotLabelFormat={{

hour:"2-digit",

minute:"2-digit",

hour12:false

}}








/>



</div>


);


}
