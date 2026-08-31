export default function ModuleFilter({

modules,

selectedModule,

setSelectedModule

}){


return (

<select

value={selectedModule}

onChange={
e=>setSelectedModule(e.target.value)
}

>


<option value="">

Tous les modules

</option>



{
modules.map(module=>(


<option

key={module._id}

value={module._id}

>


{
module.nom_module
}



</option>


))

}



</select>


);


}