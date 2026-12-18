
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

class priority_que {
    constructor(t) {
        this.items = t;
    }

    add(item) {
        if (this.items.length == 0) {
            this.items.push(item);
        }
        else {
            let c = 0
            let found = false;
            for (const t of this.items) {
                if (t[1] > item[1]) {
                    this.items.splice(c, 0, item); 
                    found = true;
                    break
                }   
                c += 1;
            }
            if (found == false) {
                this.items.push(item);
            }
            
        }
    }

    get() {
        return this.items.shift();
    }

    empty() {
        return (this.items.length == 0);
    }

    maxed(val) {
        
        for (const i of this.items) {
            if (i[1] < val) {
                return false;
            }
        }
        if (this.items.length == 0) {
            return false;
        }
        return true;
    }


}

export default class Pathfinder {
    constructor(manager) {
        this.manager = manager;
        console.log(manager.id);
        this.frontier = null;
        this.path = {};
        this.cost = {};
        
    }


    heuristic(n1,n2) {
        return ((Math.abs(n1.q-n2.q)+Math.abs((n1.q+n1.r)-(n2.q+n2.r))+Math.abs(n1.r-n2.r))/2)*10

    }

    A_star_search(start,end,allowed_n,allowed_t,avoid_units) {
        //console.log(this.heuristic(start,end));
        this.frontier = new priority_que([[start,0]]);
        this.path = new Map();
        this.cost = new Map();
        //this.path[start.cords] = null;
        this.path.set(start.cords,null);
        this.cost.set(start.cords,0);
        let worked = false;
       // this.cost[start.cords] = 0;
        while (this.frontier.empty() == false) {
            let current = this.frontier.get();
            //console.log("End and current");
           // console.log(end.cords);
           // console.log(current[0].cords);
            //await wait(200);
            if (current[0] == end) {
                worked = true;
                break;
            }
          //  console.log("Neis:");
            for (const next of this.manager.get_neis(current[0])) {
                if (!allowed_n.includes(next.nation)) {
                    continue;
                }
                if (!allowed_t.includes(next.type)) {
                    continue;
                }
                if (avoid_units) {
                    if (next.unit != null) {
                        if (next != end) {
                            continue;
                        }
                        
                    }
                }
                
               // await wait(200);
                const next_cost = this.cost.get(current[0].cords); //this.cost[current[0].cords];
              //!(Object.keys(this.cost).includes(String(next.cords)))
                if (!(this.cost.has(next.cords)) || next_cost < this.cost.get(next.cords)) {
                    //console.log(next.cords)
                    //this.cost[next.cords] = next_cost;
                    this.cost.set(next.cords,next_cost);
                    const priority = next_cost + this.heuristic(end,next);
                    this.frontier.add([next,priority]);
                    this.path.set(next.cords,[current[0].q-next.q,current[0].r-next.r]);
                    //this.path[next.cords] = [current[0].q-next.q,current[0].r-next.r];

                }

            }

        }   
       // console.log("made it");
        if (worked) {
            return this.path;
        }
        else {
            return undefined;
        }
        
    }

    search(start,max,allowed=[null],allowed_t=["water","ground"],avoid_units=true,on_land=true,both=false,all_allowed=false) {
        //console.log(this.heuristic(start,end));
        this.frontier = new priority_que([[start,0]]);
        this.path = new Map();
        this.cost = new Map();
        //this.path[start.cords] = null;
        //this.path.set(start.cords,null);
        this.cost.set(start.cords,10);
        while (this.frontier.empty() == false) {
            if (this.frontier.maxed(max*10)) {
                break;
            }
            let current = this.frontier.get();

            
          //  console.log("End and current");
           // console.log(end.cords);
           // console.log(current[0].cords);
            //await wait(200);
          //  console.log("Neis:");
            //console.log(current[1]);
            for (const next of this.manager.get_neis(current[0])) {
                if (current[1] >= max*10) {
                   break;
                }
                if (!allowed.includes(next.nation)) {
                    if (!all_allowed) {
                        continue;
                    }
                }
                if (!allowed_t.includes(next.type)) {
                    continue;
                    
                }
                if (avoid_units) {
                    if (next.unit != null) {
                        continue;
                    }
                }
               // await wait(200);
                const next_cost = this.cost.get(current[0].cords); //this.cost[current[0].cords];
              //!(Object.keys(this.cost).includes(String(next.cords)))
              //|| next_cost < this.cost.get(next.cords)
                if (!(this.cost.has(next.cords))) {
                    //console.log(next.cords)
                    //this.cost[next.cords] = next_cost;
                    this.cost.set(next.cords,next_cost+10);
                    const priority = next_cost;// + this.heuristic(start,next);
                    if (both) {
                        this.frontier.add([next,priority]);
                    }
                    else if (next.type == "water") {
                        if (on_land) {
                            this.frontier.add([next,priority+100]);
                        }
                        else {
                            this.frontier.add([next,priority]);
                        }
                        
                    }
                    else {
                        if (!on_land) {
                            this.frontier.add([next,priority+100]);
                        }
                        else {
                            this.frontier.add([next,priority]);
                        }
                    }
                    this.path.set(next.cords,[current[0].q-next.q,current[0].r-next.r]);
                    //this.path[next.cords] = [current[0].q-next.q,current[0].r-next.r];

                }

            }

        }   
       // console.log("made it");
        return this.path;
    }

    search_province(start,allowed=[null]) {
        //console.log(this.heuristic(start,end));
        this.frontier = new priority_que([[start,0]]);
        this.path = [];
        this.cost = new Map();
        //this.path[start.cords] = null;
        //this.path.set(start.cords,null);
        this.cost.set(start.cords,0);
        while (this.frontier.empty() == false) {
            let current = this.frontier.get();
          //  console.log("End and current");
           // console.log(end.cords);
           // console.log(current[0].cords);
            //await wait(200);
          //  console.log("Neis:");
            for (const next of this.manager.get_neis(current[0])) {
                if (!allowed.includes(next.nation)) {
                    continue;
                }
                
               // await wait(200);
                const next_cost = this.cost.get(current[0].cords); //this.cost[current[0].cords];
              //!(Object.keys(this.cost).includes(String(next.cords)))
              //|| next_cost < this.cost.get(next.cords)
                if (!(this.cost.has(next.cords))) {
                    //console.log(next.cords)
                    //this.cost[next.cords] = next_cost;
                    this.cost.set(next.cords,next_cost);
                    const priority = next_cost + this.heuristic(start,next);
                    if (next.type == "water") {
                        this.frontier.add([next,priority+100]);
                    }
                    else {
                        this.frontier.add([next,priority]);
                    }
                    this.path.push(next);
                    //this.path[next.cords] = [current[0].q-next.q,current[0].r-next.r];

                }

            }

        }   
       // console.log("made it");
        return this.path;
    }
}