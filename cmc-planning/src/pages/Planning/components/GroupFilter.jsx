export default function GroupFilter({

    groups = [],

    selectedGroup,

    setSelectedGroup

}) {


return (

<select

value={selectedGroup || ""}

onChange={(e)=>{

    setSelectedGroup(e.target.value);

}}

>


<option value="">
Tous les groupes
</option>


{
groups.map((g)=>(

<option

key={g._id}

value={g._id}

>

{g.nom_groupe}

</option>


))

}


</select>


);

}