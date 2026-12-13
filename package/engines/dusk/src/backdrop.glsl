// Default backdrop: the live background, sampled directly. A scene may replace this file.
vec3 backdrop(vec2 p){return live(sourceUV(p));}
