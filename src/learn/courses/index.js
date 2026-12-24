import { buildCourse } from "./buildCourse";
import traversal from "./traversal.json";
import traversalDemos from "./traversal";
import strings from "./strings.json";
import stringsDemos from "./strings";
import arithmetic from "./arithmetic.json";
import arithmeticDemos from "./arithmetic";
import hashSets from "./hash-sets.json";
import hashSetsDemos from "./hash-sets";
import hashMaps from "./hash-maps.json";
import hashMapsDemos from "./hash-maps";
import stacks from "./stacks.json";
import stacksDemos from "./stacks";
import binarySearch from "./binary-search.json";
import binarySearchDemos from "./binary-search";
import slidingWindow from "./sliding-window.json";
import slidingWindowDemos from "./sliding-window";
import prefixSum from "./prefix-sum.json";
import prefixSumDemos from "./prefix-sum";

import recursion from "./recursion.json";
import recursionDemos from "./recursion";
import greedy from "./greedy.json";
import greedyDemos from "./greedy";
import dynamicProgramming from "./dynamic-programming.json";
import dynamicProgrammingDemos from "./dynamic-programming";

export const courses = Object.fromEntries([
    [recursion, recursionDemos],
    [greedy, greedyDemos],
    [dynamicProgramming, dynamicProgrammingDemos],
    [traversal, traversalDemos],
    [strings, stringsDemos],
    [arithmetic, arithmeticDemos],
    [hashSets, hashSetsDemos],
    [hashMaps, hashMapsDemos],
    [stacks, stacksDemos],
    [binarySearch, binarySearchDemos],
    [slidingWindow, slidingWindowDemos],
    [prefixSum, prefixSumDemos],
].map(([content, demos]) => [content.id, buildCourse(content, demos)]));
