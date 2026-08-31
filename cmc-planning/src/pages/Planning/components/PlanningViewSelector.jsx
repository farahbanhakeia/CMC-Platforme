export default function PlanningViewSelector({

viewMode,

setViewMode,

groups=[],

teachers=[],

rooms=[],

selectedGroup,

setSelectedGroup,

selectedTeacher,

setSelectedTeacher,

selectedRoom,

setSelectedRoom

}){


return (

<div className="planning-selector">


<select

value={viewMode}

onChange={
e=>setViewMode(e.target.value)
}

>

<option value="all">
Vue globale
</option>


<option value="group">
Vue par groupe
</option>


<option value="teacher">
Vue par formateur
</option>


<option value="room">
Vue par salle
</option>


</select>





{
viewMode==="group" && (

<select

value={selectedGroup}

onChange={
e=>setSelectedGroup(e.target.value)
}

>

<option value="">
Tous les groupes
</option>


{
groups.map(g=>(

<option

key={g._id}

value={g._id}

>

{g.nom_groupe}

</option>

))

}

</select>

)

}





{
viewMode==="teacher" && (

<select

value={selectedTeacher}

onChange={
e=>setSelectedTeacher(e.target.value)
}

>


<option value="">
Tous les formateurs
</option>


{
teachers.map(t=>(

<option

key={t._id}

value={t._id}

>

{t.nom_formateur}
{" "}
{t.prenom_formateur}

</option>

))

}


</select>


)

}






{
viewMode==="room" && (

<select

value={selectedRoom}

onChange={
e=>setSelectedRoom(e.target.value)
}

>


<option value="">
Toutes les salles
</option>


{
rooms.map(r=>(

<option

key={r._id}

value={r._id}

>

{r.nom_salle}

</option>

))

}


</select>

)

}



</div>


);

}