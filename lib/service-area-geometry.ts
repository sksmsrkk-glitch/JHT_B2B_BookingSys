/** WGS84 longitude/latitude polygons. Stored and selected coordinates use the same 10^-6 degree grid. */
export type AreaPoint={lng:number;lat:number};
export type AreaPosition=[number,number];
export type AreaPolygon=AreaPosition[][];
export type AreaGeometry={type:'Polygon';coordinates:AreaPolygon}|{type:'MultiPolygon';coordinates:AreaPolygon[]};
export type AreaRelation='INSIDE'|'BOUNDARY'|'OUTSIDE';
type GridPoint=readonly [number,number];
type Bounds=readonly [number,number,number,number];
type Ring={points:GridPoint[];bounds:Bounds};
type Polygon={rings:Ring[];bounds:Bounds};
export type PreparedAreaGeometry={geometry:AreaGeometry;bounds:Bounds;vertices:number;polygons:Polygon[]};
export const areaGeometryLimits={polygons:16,rings:16,ringPositions:501,vertices:2000} as const;
export class AreaGeometryError extends Error{
 readonly status=400;
 constructor(readonly code:string,readonly path='geometry'){super(code);this.name='AreaGeometryError';}
}
const scale=1000000,zero=BigInt(0);
function fail(code:string,path?:string):never{throw new AreaGeometryError(code,path);}
function object(value:unknown,keys:string[],path:string){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))fail('AREA_GEOMETRY_INVALID',path);}
function ordinate(value:unknown,limit:number,path:string){if(typeof value!=='number'||!Number.isFinite(value)||Math.abs(value)>limit)fail('AREA_COORDINATE_INVALID',path);const rounded=Math.round(value*scale)/scale;return Object.is(rounded,-0)?0:rounded;}
export function normalizeAreaPoint(value:unknown):AreaPoint{object(value,['lng','lat'],'point');const p=value as AreaPoint;return {lng:ordinate(p.lng,180,'point.lng'),lat:ordinate(p.lat,90,'point.lat')};}
const same=(a:GridPoint,b:GridPoint)=>a[0]===b[0]&&a[1]===b[1];
const bounds=(points:GridPoint[]):Bounds=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const inBounds=(b:Bounds,p:GridPoint)=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
const overlap=(a:Bounds,b:Bounds)=>a[0]<=b[2]&&b[0]<=a[2]&&a[1]<=b[3]&&b[1]<=a[3];
/** Use fast exact integer arithmetic for local regions; large spans fall back to BigInt. */
function orientation(a:GridPoint,b:GridPoint,c:GridPoint){
 const x=(b[0]-a[0])*(c[1]-a[1]),y=(b[1]-a[1])*(c[0]-a[0]);
 if(Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&Number.isSafeInteger(x-y))return Math.sign(x-y);
 const cross=BigInt(b[0]-a[0])*BigInt(c[1]-a[1])-BigInt(b[1]-a[1])*BigInt(c[0]-a[0]);return cross<zero?-1:cross>zero?1:0;
}
function onSegment(a:GridPoint,b:GridPoint,p:GridPoint){return inBounds([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],p)&&orientation(a,b,p)===0;}
function segmentsMeet(a:GridPoint,b:GridPoint,c:GridPoint,d:GridPoint){
 if(!overlap([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],[Math.min(c[0],d[0]),Math.min(c[1],d[1]),Math.max(c[0],d[0]),Math.max(c[1],d[1])]))return false;
 const p=orientation(a,b,c),q=orientation(a,b,d),r=orientation(c,d,a),s=orientation(c,d,b);
 return p*q<0&&r*s<0||p===0&&onSegment(a,b,c)||q===0&&onSegment(a,b,d)||r===0&&onSegment(c,d,a)||s===0&&onSegment(c,d,b);
}
/** Half-open upward/downward crossings avoid double counting vertices and horizontal edges. */
function ringRelation(ring:Ring,p:GridPoint):AreaRelation{
 if(!inBounds(ring.bounds,p))return 'OUTSIDE';let winding=0;
 for(let i=0;i<ring.points.length-1;i++){const a=ring.points[i],b=ring.points[i+1];if(onSegment(a,b,p))return 'BOUNDARY';const side=orientation(a,b,p);if(a[1]<=p[1]){if(b[1]>p[1]&&side>0)winding++;}else if(b[1]<=p[1]&&side<0)winding--;}
 return winding===0?'OUTSIDE':'INSIDE';
}
function ringsMeet(a:Ring,b:Ring){if(!overlap(a.bounds,b.bounds))return false;for(let i=0;i<a.points.length-1;i++)for(let j=0;j<b.points.length-1;j++)if(segmentsMeet(a.points[i],a.points[i+1],b.points[j],b.points[j+1]))return true;return false;}
function normalizeRing(value:unknown,path:string,counter:{vertices:number},exterior:boolean):{positions:AreaPosition[];ring:Ring}{
 if(!Array.isArray(value)||value.length<4||value.length>areaGeometryLimits.ringPositions)fail('AREA_RING_INVALID',path);
 const positions=value.map((v,index):AreaPosition=>{if(!Array.isArray(v)||v.length!==2)fail('AREA_COORDINATE_INVALID',path+'.'+index);return [ordinate(v[0],180,path+'.'+index+'.0'),ordinate(v[1],90,path+'.'+index+'.1')];}),points:GridPoint[]=positions.map(p=>[Math.round(p[0]*scale),Math.round(p[1]*scale)]);
 if(!same(points[0],points.at(-1)!))fail('AREA_RING_NOT_CLOSED',path);
 counter.vertices+=points.length-1;if(counter.vertices>areaGeometryLimits.vertices)fail('AREA_GEOMETRY_TOO_LARGE',path);
 const seen=new Set<string>();for(let i=0;i<points.length-1;i++){const key=points[i].join('/');if(seen.has(key)||same(points[i],points[i+1]))fail('AREA_RING_DUPLICATE_POINT',path+'.'+i);seen.add(key);}
 const box=bounds(points);if(box[2]-box[0]>180*scale)fail('AREA_DATELINE_SPLIT_REQUIRED',path);
 let doubleArea=zero;for(let i=0;i<points.length-1;i++)doubleArea+=BigInt(points[i][0])*BigInt(points[i+1][1])-BigInt(points[i+1][0])*BigInt(points[i][1]);if(doubleArea===zero)fail('AREA_RING_ZERO_AREA',path);
 const last=points.length-2;for(let i=0;i<=last;i++)for(let j=i+1;j<=last;j++){
  if(j===i+1||i===0&&j===last)continue;
  if(segmentsMeet(points[i],points[i+1],points[j],points[j+1]))fail('AREA_RING_SELF_INTERSECTION',path);
 }
 // Adjacent collinear edges may continue straight but cannot fold back over each other.
 for(let i=0;i<=last;i++){const a=points[(i+last)%(last+1)],b=points[i],c=points[i+1];if(orientation(a,b,c)===0&&(onSegment(a,b,c)||onSegment(b,c,a)))fail('AREA_RING_SELF_INTERSECTION',path);}
 if(exterior?doubleArea<zero:doubleArea>zero){positions.reverse();points.reverse();}
 return {positions,ring:{points,bounds:box}};
}
function normalizePolygon(value:unknown,path:string,counter:{vertices:number}):{coordinates:AreaPolygon;polygon:Polygon}{
 if(!Array.isArray(value)||!value.length||value.length>areaGeometryLimits.rings)fail('AREA_POLYGON_INVALID',path);
 const normalized=value.map((ring,index)=>normalizeRing(ring,path+'.'+index,counter,index===0)),rings=normalized.map(r=>r.ring),outer=rings[0];
 for(let i=1;i<rings.length;i++){
  if(ringRelation(outer,rings[i].points[0])!=='INSIDE'||ringsMeet(outer,rings[i]))fail('AREA_HOLE_OUTSIDE_OR_TOUCHING',path+'.'+i);
  for(let j=1;j<i;j++)if(ringsMeet(rings[i],rings[j])||ringRelation(rings[i],rings[j].points[0])!=='OUTSIDE'||ringRelation(rings[j],rings[i].points[0])!=='OUTSIDE')fail('AREA_HOLES_OVERLAP',path+'.'+i);
 }
 return {coordinates:normalized.map(r=>r.positions),polygon:{rings,bounds:outer.bounds}};
}
export function prepareAreaGeometry(value:unknown):PreparedAreaGeometry{
 object(value,['type','coordinates'],'geometry');const input=value as AreaGeometry,counter={vertices:0};let geometry:AreaGeometry,polygons:Polygon[];
 if(input.type==='Polygon'){const p=normalizePolygon(input.coordinates,'geometry.coordinates',counter);geometry={type:'Polygon',coordinates:p.coordinates};polygons=[p.polygon];}
 else if(input.type==='MultiPolygon'){
  if(!Array.isArray(input.coordinates)||!input.coordinates.length||input.coordinates.length>areaGeometryLimits.polygons)fail('AREA_GEOMETRY_TOO_LARGE','geometry.coordinates');
  const all=input.coordinates.map((p,index)=>normalizePolygon(p,'geometry.coordinates.'+index,counter));geometry={type:'MultiPolygon',coordinates:all.map(p=>p.coordinates)};polygons=all.map(p=>p.polygon);
 }else fail('AREA_GEOMETRY_INVALID','geometry.type');
 const all=polygons.flatMap(p=>p.rings[0].points);return {geometry,vertices:counter.vertices,polygons,bounds:bounds(all)};
}
export const normalizeAreaGeometry=(value:unknown):AreaGeometry=>prepareAreaGeometry(value).geometry;
function polygonRelation(polygon:Polygon,point:GridPoint):AreaRelation{
 const outer=ringRelation(polygon.rings[0],point);if(outer==='OUTSIDE')return outer;
 for(const hole of polygon.rings.slice(1))if(ringRelation(hole,point)!=='OUTSIDE')return 'OUTSIDE';return outer;
}
/** Polygon exteriors include their boundary; excluded holes include neither their interior nor boundary. MultiPolygon members form one union. */
export function preparedAreaRelation(prepared:PreparedAreaGeometry,value:unknown):AreaRelation{
 const p=normalizeAreaPoint(value),point:GridPoint=[Math.round(p.lng*scale),Math.round(p.lat*scale)],points:GridPoint[]=Math.abs(point[0])===180*scale?[point,[-point[0],point[1]]]:[point];let result:AreaRelation='OUTSIDE';
 for(const coordinate of points)for(const polygon of prepared.polygons){if(!inBounds(polygon.bounds,coordinate))continue;const relation=polygonRelation(polygon,coordinate);if(relation==='INSIDE')return relation;if(relation==='BOUNDARY')result=relation;}
 return result;
}
export const areaPointRelation=(geometry:unknown,point:unknown):AreaRelation=>preparedAreaRelation(prepareAreaGeometry(geometry),point);
export const areaContains=(geometry:unknown,point:unknown)=>areaPointRelation(geometry,point)!=='OUTSIDE';
