<?php

namespace App;

enum RideProvider: string
{
    case Grab = 'Grab';
    case GreenGsm = 'GreenGSM';
    case InDrive = 'inDrive';
    case JoyRide = 'JoyRide';
    case Angkas = 'Angkas';
    case MoveIt = 'MoveIt';
    case Maxim = 'Maxim';
    case Xpress = 'Xpress';
    case Lalamove = 'Lalamove';
    case Taxi = 'Taxi';
    case Tricycle = 'Tricycle';
    case Jeepney = 'Jeepney';
    case Bus = 'Bus';
    case Train = 'Train';
    case Shuttle = 'Shuttle';
    case Ferry = 'Ferry';
    case Other = 'Other';
}
