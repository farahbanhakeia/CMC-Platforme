export default function TeacherFilter({

    teachers = [],

    selectedTeacher,

    setSelectedTeacher

}) {


return (

<select

value={selectedTeacher || ""}

onChange={(e)=>{

    setSelectedTeacher(e.target.value);

}}

>


<option value="">
Tous les formateurs
</option>



{
teachers.map((t)=>(


<option

key={t._id}

value={t._id}

>

{t.nom_formateur} {t.prenom_formateur}

</option>


))

}



</select>

);


}