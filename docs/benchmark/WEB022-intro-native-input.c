#define _GNU_SOURCE
#include <dlfcn.h>
#include <stdint.h>
#include <string.h>
#include <time.h>
#include <stdio.h>
typedef union {uint32_t type; uint8_t pad[56];struct {uint32_t type,timestamp,windowID;uint8_t state,repeat,pad2,pad3;int32_t scancode,sym;uint16_t mod;uint32_t unused;} key;} ev_t;
static int phase=0;static double start=0;
static double clock_sec(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec/1e9;}
int SDL_PollEvent(ev_t *e){static int(*real_poll)(ev_t*)=0;if(!real_poll)real_poll=dlsym(RTLD_NEXT,"SDL_PollEvent");int r=real_poll(e);if(r||!e)return r;double t=clock_sec();if(start==0)start=t;if((phase==0&&t-start>2.0)||(phase==1&&t-start>2.15)){memset(e,0,sizeof(*e));e->type=phase==0?0x300:0x301;e->key.state=phase==0?1:0;e->key.windowID=1;e->key.scancode=40;e->key.sym=13;fprintf(stderr,"BENCH_NATIVE_INTRO_KEY|%s\n",phase==0?"RETURN_DOWN":"RETURN_UP");phase++;return 1;}return 0;}
