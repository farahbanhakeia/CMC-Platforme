import GroupFilter from "./GroupFilter";
import TeacherFilter from "./TeacherFilter";
import RoomFilter from "./RoomFilter";
import ModuleFilter from "./ModuleFilter";



export default function PlanningFilters({

groups,

teachers,

rooms,

modules,


selectedGroup,
setSelectedGroup,


selectedTeacher,
setSelectedTeacher,


selectedRoom,
setSelectedRoom,


selectedModule,
setSelectedModule

}){


return (

<div className="planning-filters">


<GroupFilter

groups={groups}

selectedGroup={selectedGroup}

setSelectedGroup={setSelectedGroup}

/>



<TeacherFilter

teachers={teachers}

selectedTeacher={selectedTeacher}

setSelectedTeacher={setSelectedTeacher}

/>




<RoomFilter

rooms={rooms}

selectedRoom={selectedRoom}

setSelectedRoom={setSelectedRoom}

/>




<ModuleFilter

modules={modules}

selectedModule={selectedModule}

setSelectedModule={setSelectedModule}

/>


</div>


);


}