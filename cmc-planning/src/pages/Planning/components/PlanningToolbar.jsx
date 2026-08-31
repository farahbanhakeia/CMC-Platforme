export default function PlanningToolbar({

    onGenerate,

    onDeleteAll,

    loading

}){


return (

<div className="planning-toolbar">


<button

onClick={onGenerate}

disabled={loading}

>


{
loading ?

"Génération..."

:

"Générer planning"

}


</button>




<button

className="danger"

onClick={onDeleteAll}

>


Supprimer tout


</button>



</div>

);


}