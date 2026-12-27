// B1982: a list that is filled anew for every picture. An array emptied (length=0) gives its memory away and gets it again, twice over
// while it grows: unseen.js and draw-list.js made some 40 KB of rubbish a picture that way. This one is written over; what is left of a longer
// one from before is let go by end(), or it would keep the meshes of tiles taken down.
export class Row{
  constructor(){this.at=[];this.n=0;this.full=0}
  push(o){this.at[this.n++]=o}
  begin(){this.n=0}
  // at as a plain list of just this picture's (scene.children).
  cut(){const {at,n}=this;if(at.length>n)at.length=n;this.full=n;return at}
  end(){const {at,n}=this;for(let i=n;i<this.full;i++)at[i]=null;this.full=n}
}
