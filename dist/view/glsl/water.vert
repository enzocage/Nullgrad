#version 300 es
precision highp float;
uniform mat4 clip;
uniform vec3 eye;
out vec3 position;
void main(){
    vec2 p=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.);
    vec2 coord=eye.xz+3040.*p;
    position=vec3(coord.x,-.45,coord.y);
    gl_Position=clip*vec4(position,1.);
}
