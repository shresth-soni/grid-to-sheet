// Public demo and synthetic screenshots. No page data is used.
export function sample(){
  const products=['Linen notebook','Ceramic mug','Studio planner','Brass pen','Walnut tray','Risograph print','Oak desk lamp','Canvas tote','Glass carafe','Maple ruler','Cotton apron','Desk pad']
  const cities=['Mumbai','Bengaluru','Pune','Chennai','Delhi','Kolkata']
  const sampleRows=Array.from({length:27},(_,i)=>[
    '00'+(81734+i),products[i%products.length],cities[(i*5+2)%cities.length],
    String(2+(i*7)%18),'$'+((i*137+42)%680+0.5).toFixed(2),['Delivered','In transit','Processing','Delivered','Shipped'][i%5]])
  sampleRows.splice(10,0,[...sampleRows[2]],Array(6).fill(''))
  const rows=[['Order ID','Product','Destination','Units','Amount','Status'],...sampleRows]
  return {site:'Sample data',tables:[
    {name:'Studio orders',rows,headers:1,urls:rows.map(([id],i)=>['',id&&i?'https://example.org/products/'+id:'','','','',''])},
    {name:'Stock levels',headers:1,rows:[['Product','In stock','Reorder at'],...products.map((x,i)=>[x,String(i*5+7),'12'])]},
    {name:'Shipping rates',headers:1,rows:[['City','Standard','Express'],...cities.map((x,i)=>[x,'$'+(2+i),'$'+(8+i)])]}
  ]}
}
