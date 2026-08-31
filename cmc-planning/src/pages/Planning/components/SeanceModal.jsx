export default function SeanceModal({

open,

seance,

onClose,

onSave


}){


if(!open)

return null;




return (

<div className="modal">


<div className="modal-content">


<h2>
Modifier séance
</h2>



<label>
Jour
</label>


<input

value={seance.jour}

/>



<label>
Début
</label>


<input

value={seance.start}

/>




<label>
Fin
</label>


<input

value={seance.end}

/>



<button

onClick={onSave}

>

Enregistrer

</button>



<button

onClick={onClose}

>

Fermer

</button>


</div>


</div>

);


}