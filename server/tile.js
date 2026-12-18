export default class Tile {
    constructor(q,r,t,c,f,game_m){
        this.q = q;
        this.r = r;
        this.x = q;
        this.cords = [q,r];
        this.y = Math.floor(q/2)+r;
        this.cords_xy = [this.x,this.y];
        this.width = 32;
        this.height = 28;
        this.image = "tiles_im";
        this.type = t;
        this.nation = c;
        this.game_m = game_m;
        this.object = null;
        this.unit = null;
        //this.game_m.sprites.add(this);
        this.frame = f;

    }

    get_dist(n1) {
        return ((Math.abs(n1.q-this.q)+Math.abs((n1.q+n1.r)-(this.q+this.r))+Math.abs(n1.r-this.r))/2);

    }

    update_im() {
        if (this.nation != null) {
            this.frame = this.game_m.color_to_frame[this.nation.color];
        }
    }

    //kill() {
        //this.game_m.sprites.remove(this);
   // }
}