#version 300 es
precision highp float;
uniform sampler2D fields;
flat in int surface;
in vec2 extra;
void main(){
    if(surface==8 && texture(fields,extra).a < 0.32) discard;
}
