export default function DeleteConfirm({

open,

onConfirm,

onCancel

}){


if(!open)

return null;



return (

<div className="modal">


<div className="modal-content">


<h3>
Confirmation
</h3>


<p>
Voulez-vous supprimer cette séance ?
</p>



<button

onClick={onConfirm}

>

Supprimer

</button>



<button

onClick={onCancel}

>

Annuler

</button>


</div>

</div>


);


}