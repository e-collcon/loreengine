/// <reference path="./art-urls.d.ts" />
/** Lazy asset URLs for the standalone terrain proof. */
import grass from '../art/white-noon/ground/plains.png?url';
import meadow from '../art/dordogne/batch1/ground/meadow.svg?url';
import woods from '../art/dordogne/batch1/ground/woods-floor.svg?url';
import limestone from '../art/white-noon/cliff/limestone.png?url';
import shallows from '../art/white-noon/ground/shallows.png?url';
import river from '../art/white-noon/ground/river.png?url';
import ocean from '../art/white-noon/ground/ocean.png?url';
import tuft from '../art/dordogne/batch1/decor/grassland/tuft-a.svg?url';
import oldRock from '../art/dordogne/batch1/cliff/limestone.svg?url';

export { tuft, oldRock };
export const waters = { shallows, river, ocean };
export const sources = { grass, meadow, woods, limestone };
