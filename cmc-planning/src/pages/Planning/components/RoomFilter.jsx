// src/pages/Planning/components/RoomFilter.jsx


export default function RoomFilter({
    rooms,
    onChange
}) {


    return (

        <select

            onChange={(e)=>onChange(e.target.value)}

        >

            <option value="">
                Toutes les salles
            </option>



            {
                rooms.map(room => (

                    <option

                        key={room._id}

                        value={room._id}

                    >

                        {
                            room.nom
                            ||
                            room.name
                        }


                    </option>

                ))
            }



        </select>


    );


}