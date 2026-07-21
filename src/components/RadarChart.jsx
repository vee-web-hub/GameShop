export default function RadarChart({scores}) {

const max = Math.max(...Object.values(scores));

return (
<div className="radar-box">

{
Object.entries(scores).map(([name,value])=>(
<div key={name} className="radar-row">

<div className="radar-name">
{name}
</div>


<div className="radar-bar">

<div
className="radar-fill"
style={{
width:`${(value/max)*100}%`
}}
/>

</div>


<div className="radar-score">
{value}
</div>

</div>
))
}

</div>
)

}