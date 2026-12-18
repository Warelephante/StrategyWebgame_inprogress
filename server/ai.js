import {House,Tower} from './objects.js';

export default class Ai {
    constructor(nation,para) {
        this.nation = nation;
        this.paras = para;
        this.aggression = para[0];
        this.caution = para[1];
        this.all_border_nations = [];
        this.border_nations = [];

    }

    randint(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    pickrandom(list) {
        let num = Math.floor(Math.random() * (list.length - 0 + 1)) + 0;
        return list[num];
    }

    getWarScore(nat) {
        let score = 0;
        
        if (this.border_nations.includes(nat)) {
            score += 50 - 10*this.nation.at_war.length;
        }

        let unit_ratio = Math.max(this.nation.get_unit_count(),1)/Math.max(nat.get_unit_count(),1);
        if (unit_ratio >= 1) {
            score += Math.round(25*(unit_ratio-1));
        }
        else if (unit_ratio < 1) {
            score -= Math.round(25*((1/unit_ratio)-1));
        }
        
        let money_ratio = Math.max(this.nation.get_total_money(),1)/Math.max(nat.get_total_money(),1);
        if (money_ratio >= 1) {
            score += Math.round(1*(money_ratio-1));
        }
        else if (money_ratio < 1) {
            score -= Math.round(1*((1/money_ratio)-1));
        }
        
        let land_ratio = Math.max(this.nation.get_total_pure_income(),1)/Math.max(nat.get_total_pure_income(),1);
        
        if (land_ratio >= 1) {
            score += Math.round(15*(land_ratio-1));
        }
        else if (land_ratio < 1) {
            score -= Math.round(15*((1/land_ratio)-1));
        }
        console.log("War score: "+score+" "+nat.name);
        return score;

    }

    getallyScore(nat) {
        let score = 0;
        
        if (this.border_nations.includes(nat)) {
            score -= 50 + 10*this.nation.at_war.length;
        }

        let unit_ratio = Math.max(this.nation.get_unit_count(),1)/Math.max(nat.get_unit_count(),1);
        if (unit_ratio >= .7 && unit_ratio <= 1.7) {
            score += Math.round(25);
        }
        else {
            score -= Math.round(25);
        }
        
        let money_ratio = Math.max(this.nation.get_total_money(),1)/Math.max(nat.get_total_money(),1);
        if (money_ratio >= .7 && money_ratio <= 1.7) {
            score += Math.round(10);
        }
        else {
            score -= Math.round(10);
        }
        
        let land_ratio = Math.max(this.nation.get_total_pure_income(),1)/Math.max(nat.get_total_pure_income(),1);
        
        if (land_ratio >= .7 && land_ratio <= 1.7) {
            score += Math.round(15);
        }
        else {
            score -= Math.round(15);
        }
        console.log("ally score: "+score+" "+nat.name);
        return score;

    }

    getclosest(list,tile) {
        if (list.length == 0) {
            return null;
        }
        let closest = list[0];
        for (const t of list) {
            let dist = tile.get_dist(t);
            if (dist < tile.get_dist(closest)) {
                closest = t;
            }
        }
        return closest;

    }

    getfarthest(list,tile) {
        if (list.length == 0) {
            console.log("list emtpy");
            return null;
        }
        let far = list[0];
        for (const t of list) {
            let dist = tile.get_dist(t);
            if (dist > tile.get_dist(far)) {
                far = t;
            }
        }
        return far;

    }

    get_ring() {

    }

    get_all_border_nations() {
        thid.all_border_nations = [];
        let manager = this.nation.game_m;
        for (const prov of this.nation.get_ordered_provinces()) {

            for (const t of prov) {
                for (const n of manager.get_neis(t)) {
                    if (n.nation != this.nation) {
                        if (n.type == "ground") {
                            if (this.all_border_nations.includes(n.nation) == false && n.nation != null) {
                                this.all_border_nations.push(n.nation);
                            }
                           
                        }
                        
                    }

                }
            }
        }
    }


    turn() {
        let manager = this.nation.game_m;
        this.nation.discard_text();
        for (const message of this.nation.messages) {
            if (manager.verify_deal(message,this.nation,manager.get_nation_from_color(message.sender.color)) == false) {
                continue;
            }
            let my_benefit = 0;

            let other_benefit = 0;

            for (const u of message.this_side) {
                
                if (u.type == "land") {
                    for (const t of u.tiles) {
                        let til = manager.get_tile_xy(t[0],t[1]);
                        let am = 15;
                        if (til.object) {
                            if (til.object.subtype == "house") {
                                am += 20;
                            }
                        }
                        my_benefit -= am;
                        other_benefit += am;
                    }
                }
                if (u.type == "war") {
                    this.get_all_border_nations();
                    let val = Math.max(0,(100-this.getWarScore(manager.get_nation_from_color(u.target))));
                    my_benefit -= val;

                    
                }
                if (u.type == "ally") {
                    this.get_all_border_nations();
                    let val = Math.min(100,this.getWarScore(manager.get_nation_from_color(u.target)));
                    my_benefit -= val;
                    
                }
                if (u.type == "money") {
                    my_benefit -= u.amount;
                    other_benefit += u.amount;
                }
                if (u.type == "peace") {
                    if (this.nation.get_relation(manager.get_nation_from_color(message.sender.color)) == "war") {
                        my_benefit += 50-this.getWarScore(manager.get_nation_from_color(message.sender.color));
                    }
                }
            }

            for (const u of message.other_side) {
                if (u.type == "land") {
                    for (const t of u.tiles) {
                        let til = manager.get_tile_xy(t[0],t[1]);
                        let am = 15;
                        if (til.object) {
                            if (til.object.subtype == "house") {
                                am += 20;
                            }
                        }
                        my_benefit += am;
                        other_benefit -= am;
                    }
                }
                if (u.type == "war") {
                    this.get_all_border_nations();
                    let val = Math.min(100,(this.getWarScore(manager.get_nation_from_color(u.target)-50)));
                    my_benefit += val;

                    
                }
                if (u.type == "ally") {
                    this.get_all_border_nations();
                    let val = Math.min(100,this.getWarScore(manager.get_nation_from_color(u.target)));
                    my_benefit -= val;
                    
                }
                if (u.type == "money") {
                    my_benefit += u.amount;
                    other_benefit -= u.amount;
                }
                if (u.type == "peace") {
                    if (this.nation.get_relation(manager.get_nation_from_color(message.sender.color)) == "war") {
                        my_benefit += 50-this.getWarScore(manager.get_nation_from_color(message.sender.color));
                    }
                }
            }
            if (my_benefit > other_benefit) {
                if (10+Math.min(45,my_benefit) < this.randint(1,100)) {
                    manager.accept_deal(message,this.nation,manager.get_nation_from_color(message.sender.color));
                }
                
            }
            
        }

        for (const nat of this.nation.at_war) {
            if (21 > this.randint(1,100)) {
                let deal = {type:"deal",sender:{color:this.nation.color}};
                let diff = 50-this.getWarScore(nat);
                deal.other_side = [{type:"peace"}];
                deal.this_side = [];
                if (diff < 0) {
                    deal.other_side.push({type:"money",amount:(-diff)+this.randint(0,20)});
                }
                if (diff > 0) {
                    deal.this_side.push({type:"money",amount:(diff)-10+this.randint(0,20)});
                }

                nat.recieve_deal(deal);

            }
        }

        for (const nat of this.nation.alliances) {
            if (10 > this.randint(1,100)) {
                this.nation.break_alliance(nat);

            }
        }

        for (const nat of this.nation.game_m.nations) {
            if (this.nation.get_relation(nat) == "nuetral") {
                let score = this.getallyScore(nat);
                if (score > this.randint(40,100)) {
                    let deal = {type:"deal",sender:{color:this.nation.color}};
                    deal.other_side = [{type:"ally"}];
                    deal.this_side = [];
                    nat.recieve_deal(deal);
                }
            }
        }

        

        for (const prov of this.nation.get_ordered_provinces()) {
            let num_houses = 0;
            let units = [];
            let num_inf = 0;
            let num_tank = 0;
            let num_art = 0;
            this.border_tiles = [];
            this.nuetral_border_land_tiles = [];
            this.other_war_land_tiles = [];
            this.coast_tiles = [];
            this.border_nations = [];
            for (const t of prov.tiles) {
                //console.log(t.object);
                if (t.object) {
                    if (t.object.subtype == "house") {
                        num_houses += 1;
                    }
                }
                if (t.unit) {
                    units.push(t.unit);
                    if (t.unit.type == "tank") {
                        num_tank += 1;
                    }
                    else if (t.unit.type == "artillery") {
                        num_art += 1;
                    }
                    else {
                        num_inf += 1;
                    }
                }

                for (const n of manager.get_neis(t)) {
                    if (n.nation != this.nation) {
                        this.border_tiles.push(t);
                       
                        break;
                    }
                }

                for (const n of manager.get_neis(t)) {
                    if (n.nation != this.nation) {
                        if (n.type == "ground") {
                            if (n.nation == null) {
                                if (this.nuetral_border_land_tiles.includes(n) == false) {
                                    this.nuetral_border_land_tiles.push(n);
                                }
                                
                            }
                            else if (this.nation.at_war.includes(n.nation)) {
                                if (this.other_war_land_tiles.includes(n) == false) {
                                    this.other_war_land_tiles.push(n);
                                }
                            }
                            if (this.border_nations.includes(n.nation) == false && n.nation != null) {
                                this.border_nations.push(n.nation);
                            }
                            if (this.all_border_nations.includes(n.nation) == false && n.nation != null) {
                                this.all_border_nations.push(n.nation);
                            }

                           
                        }
                        else {
                            if (this.coast_tiles.includes(t) == false) {
                                this.coast_tiles.push(t);
                            }
                        }
                        
                    }

                }



                
            }

            

            if ((num_houses/prov.tiles.length) < .5) {
                let choices = [];
                for (const t of prov.tiles) {
                    if (t.object == null) {
                        
                        choices.push(t);
                    }
                    
                }
                if (choices.length != 0) {
                    this.make_house(choices[this.randint(0,choices.length-1)]);
                }
            }

            let threshold = .25;
            if (this.nation.at_war.length != 0) {
                threshold = .4;
            }

            if ((units.length/prov.tiles.length) < threshold) {
                let choices = [];
                for (const t of prov.tiles) {
                    if (t.unit == null) {
                        
                        choices.push(t);
                    }
                    
                }
                if (choices.length != 0) {
                    let cl = "inf";
                    if (units.length > 3) {
                        if (num_tank < .2*units.length) {
                            cl = "tank";
                        }
                        else if (num_art < .2*units.length) {
                            cl = "art";
                        }

                    }

                    this.make_unit(choices[this.randint(0,choices.length-1)],cl);
                }
            }
            console.log(units.length);
            if (this.nation.at_war.length == 0) {
                for (const u of units) {
                   
                    while (u.movement > 0) {
                        
                        let target = null;
                        if (this.nuetral_border_land_tiles.length > 0) {
                            
                            let target = this.getclosest(this.nuetral_border_land_tiles,u.tile);
                            console.log(target.get_dist(u.tile));
                            this.move_unit(u,target);

                        }
                        else {
                            this.move_border(u);
                        }
                    }
                }

                for (const sh of prov.ships) {
                    while (sh.movement > 0) {
                        
                        let target = null;
                        if (this.coast_tiles.length > 0) {
                            let lis = [];
                            for (const t of this.coast_tiles) {
                                if (t.unit == null) {
                                    lis.push(t);
                                }
                            }
                            if (lis.length == 0) {
                                sh.movement = 0;
                                continue;
                            }
                            
                            let target = this.getclosest(lis,sh.tile);
                            
                            this.move_unit(sh,target,"water");

                        }
                        else {
                            sh.movement = 0;
                        }
                    }

                }

                for (const n of this.border_nations) {
                    let scr = this.getWarScore(n);
                    if (scr >= 75) {
                        let ran = this.randint(1,100);
                        if (ran < scr-75+10) {
                            this.nation.declare_war(n);
                        }
                    }
                }
            }
            else {
                for (const sh of prov.ships) {
                    while (sh.movement > 0) {
                        let search = manager.path_finder.search(sh.tile,sh.movement+1,[],["ground","water"],false,false,false,false);
                        let vision = [];
                        
                        let tils = Array.from(search.keys());
                        for (const t of tils) {
                            vision.push(manager.get_tile(t[0],t[1]));
                        }
                        let targets = [];
                        let attacked = false;
                        for (const t of vision) {
                            if (t.unit != null) {
                                
                                if (this.nation.get_war_colors().includes(t.unit.color)) {
                                    //console.log("DISTANCE:"+u.tile.get_dist(t));
                                    if (sh.tile.get_dist(t) == 1) {
                                        sh.attack(t.unit);
                                        attacked = true;
                                        break;
                                        console.log("attacked");
                                    }
                                    else {
                                        targets.push(t);
                                    }
                                    
                                }
                            }
                        }
                        if (attacked) {
                            break;
                        }
                        let pass = false;
                        if (targets.length >= 1) {
                            pass = true;
                            console.log("units");
                            let target = this.getclosest(targets,sh.tile);
                            
                            let result = this.move_unit(sh,target);
                            if (result == "fail") {
                                pass = false;
                            }
                        }

                        if (!pass) {
                            let ts = [];
                            for (const n of this.nation.at_war) {
                                let tils = [];
                                for (const p of n.provinces) {
                                    for (const t of p.tiles) {
                                        tils.push(t);
                                    }

                                }
                                ts.push(this.getclosest(tils,sh.tile));
                            }
                            let targ = this.getclosest(ts,sh.tile);
                            let path = manager.path_finder.A_star_search(sh.tile,targ,this.nation.troops_moveable(),["ground","water"],true);
                            if (path == undefined) {
                                this.move_ship_ashore(sh);
                            }
                            else {
                                this.move_unit(sh,targ,"water");

                            }
                        }
                    }

                }
                for (const u of units) {
                    
                    //console.log(u.movement);
                    while (u.movement > 0) {
                        if (u.type == "artillery") {
                            let search = manager.path_finder.search(u.tile,u.max_range+1,[],["ground","water"],false,true,true,true);
                            let vision = [];
                            
                            let tils = Array.from(search.keys());
                            for (const t of tils) {
                                vision.push(manager.get_tile(t[0],t[1]));
                            }
                            let targets = [];

                            let best_tile = null;
                            let best_value = 1;
                            
                            for (const t of vision) {
                                if (u.tile.get_dist(t) < u.min_range) {
                                    if (t.unit != null) {
                                        let search2 = manager.path_finder.search(u.tile,u.movement,this.nation.troops_moveable(),["ground","water"],true,true);
                                        let places = [];
                            
                                        let tils2 = Array.from(search2.keys());
                                        for (const t of tils2) {
                                            places.push(manager.get_tile(t[0],t[1]));
                                        }
                                        let targ = this.getfarthest(places,t);
                                        this.move_unit(u,targ);
                                        break;

                                    }
                                    continue;
                                }
                                let value = 0;
                                if (t.unit != null) {
                                    if (this.nation.get_war_colors().includes(t.unit.color)) {
                                        value += 1;
                                    }

                                }
                                for (const n of manager.get_neis(t)) {
                                    if (n.unit != null) {
                                        if (this.nation.get_war_colors().includes(n.unit.color)) {
                                            value += 1;
                                        }
                                    }
                                }
                                if (value >= best_value) {
                                    best_tile = t;
                                    best_value = value;
                                }
                            }
                            if (best_tile != null) {
                                u.shoot(best_tile);
                            } 
                            else {
                                this.move_toward_enemy_nation(u);
                            }
                            break;

                        }
                        let search = manager.path_finder.search(u.tile,u.movement+1,[],["ground","water"],false,true,true,true);
                        let vision = [];
                        
                        let tils = Array.from(search.keys());
                        for (const t of tils) {
                            vision.push(manager.get_tile(t[0],t[1]));
                        }
                        let targets = [];
                        let attacked = false;
                        for (const t of vision) {
                            if (t.unit != null) {
                                
                                if (this.nation.get_war_colors().includes(t.unit.color)) {
                                    //console.log("DISTANCE:"+u.tile.get_dist(t));
                                    if (u.tile.get_dist(t) == 1) {
                                        u.attack(t.unit);
                                        attacked = true;
                                        break;
                                        console.log("attacked");
                                    }
                                    else {
                                        targets.push(t);
                                    }
                                    
                                }
                            }
                        }
                        if (attacked) {
                            break;
                        }
                        let pass = false;
                        if (targets.length >= 1) {
                            pass = true;
                            console.log("units");
                            let target = this.getclosest(targets,u.tile);
                            
                            let result = this.move_unit(u,target);
                            if (result == "fail") {
                                pass = false;
                            }
                        }
                        if (this.other_war_land_tiles.length > 0 && !pass) {
                            pass = true;
                            console.log("Border");
                            let target = this.getclosest(this.other_war_land_tiles,u.tile);
                            
                            let result = this.move_unit(u,target);
                            if (result == "fail") {
                                pass = false;
                            }

                        }
                        if (!pass) {
                            let ts = [];
                            for (const n of this.nation.at_war) {
                                let tils = [];
                                for (const p of n.provinces) {
                                    for (const t of p.tiles) {
                                        tils.push(t);
                                    }

                                }
                                ts.push(this.getclosest(tils,u.tile));
                            }
                            let targ = this.getclosest(ts,u.tile);
                            let path = manager.path_finder.A_star_search(u.tile,targ,this.nation.troops_moveable(),["ground"],true);
                            if (path == undefined) {
                                path = manager.path_finder.A_star_search(u.tile,targ,this.nation.troops_moveable(),["ground","water"],true);
                                if (path == undefined) {
                                    this.move_border(u);
                                }
                                else {
                                    this.move_unit(u,targ,"water");
                                }
                            }
                            else {

                                this.move_unit(u,targ);

                            }
                            
                        }
                    }
                }

            }

        }
    }

    make_unit(tile,ty) {
        if (ty == "inf") {
            this.nation.game_m.build_unit(tile,this.nation);
        }
        else {
            this.nation.game_m.build_unit(tile,this.nation,ty);
        }

    }

    move_border(unit) {
        if (this.border_tiles.includes(unit.tile)) {
            unit.movement = 0;
            return;
        }
        let tars = [];
        for (const t of this.border_tiles) {
            if (t.unit == null) {
                tars.push(t);
            }
        }
        let targ = this.getclosest(tars,unit.tile);
        this.move_unit(unit,targ);
    }

    move_unit(unit,target,type="ground") {
        let manager = this.nation.game_m;
        let path = null;
        if (type == "ground") {
            path = manager.path_finder.A_star_search(unit.tile,target,this.nation.troops_moveable(),["ground"],true);
        }
        else {
            path = manager.path_finder.A_star_search(unit.tile,target,this.nation.troops_moveable(),["ground","water"],true);
        }
        if (path == undefined) {
            unit.movement = 0;
            console.log("fail");
            return "fail";
        }
        let unit_path = [];
        let til = target.cords;
        while(til != unit.tile.cords) {
            unit_path.unshift(manager.get_tile(til[0],til[1]));
            til = manager.get_tile(til[0]+path.get(til)[0],til[1]+path.get(til)[1]).cords;
        }
        let update_tiles = []
        let fin = false;
        for (const c of unit_path) {
            if (fin) {
                break;
            }
            if (unit.movement == 0) {
                break;
            }
            update_tiles.push(c);
            if (this.nation.can_move(c.nation)) {
                unit.move(c);
                this.clear_tile(c);
                for (const ti of manager.get_neis(c)) {
                    if (ti == target && target.unit != null) {
                        unit.movement = 0;
                        fin = true;
                    }
                    if (this.nation.get_relation(ti.nation) == "war") {
                        if (ti.unit != null) {
                            unit.attack(ti.unit);
                            //console.log(ti.unit.health);
                            
                            
                            fin = true;
                        }
                    }
                }
            }
        }
        manager.update_tils(update_tiles);
        return "success";

    }

    clear_tile(tile) {
        if (this.nuetral_border_land_tiles.includes(tile)) {
            for (let i = 0; i < this.nuetral_border_land_tiles.length; i++) {
                if (this.nuetral_border_land_tiles[i] == tile) {
                    this.nuetral_border_land_tiles.splice(i,1);
                }
            }

        }   
        if (this.other_war_land_tiles.includes(tile)) {
            for (let i = 0; i < this.other_war_land_tiles.length; i++) {
                if (this.other_war_land_tiles[i] == tile) {
                    this.other_war_land_tiles.splice(i,1);
                }
            }

        }  
    }

    



    make_house(tile) {
        let prov = this.nation.get_province(tile);
        if (prov.money > House.cost && tile.object == null) {
            prov.money -= House.cost;
            new House(tile,this.nation.game_m);
            
        }

    }

    move_ship_ashore(ship) {            
        let target = null;
        if (this.coast_tiles.length > 0) {
            let lis = [];
            for (const t of this.coast_tiles) {
                if (t.unit == null) {
                    lis.push(t);
                }
            }
            if (lis.length == 0) {
                ship.movement = 0;
                return;
            }
            
            let target = this.getclosest(lis,ship.tile);
            
            this.move_unit(ship,target,"water");

        }
        else {
            ship.movement = 0;
        }
    

    }

    move_toward_enemy_nation(unit) {
        let pass = true;
        if (this.other_war_land_tiles.length > 0) {
            pass = true;
            console.log("Border");
            let target = this.getclosest(this.other_war_land_tiles,unit.tile);
            
            let result = this.move_unit(unit,target);
            if (result == "fail") {
                pass = false;
            }

        }
        else {
            pass = false;
        }
        if (!pass) {
            let ts = [];
            for (const n of this.nation.at_war) {
                let tils = [];
                for (const p of n.provinces) {
                    for (const t of p.tiles) {
                        tils.push(t);
                    }

                }
                ts.push(this.getclosest(tils,unit.tile));
            }
            let targ = this.getclosest(ts,unit.tile);
            let path = manager.path_finder.A_star_search(unit.tile,targ,this.nation.troops_moveable(),["ground"],true);
            if (path == undefined) {
                path = manager.path_finder.A_star_search(unit.tile,targ,this.nation.troops_moveable(),["ground","water"],true);
                if (path == undefined) {
                    
                    this.move_border(unit);

                }
                else {
                    this.move_unit(unit,targ);
                }
            }
            else {
                this.move_unit(unit,targ);

            }
            
        }


    }

}