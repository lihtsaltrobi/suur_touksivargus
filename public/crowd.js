// Variety for the street crowd, derived from each walker's seed so that
// every client dresses the same walker the same way.

// The join screen's profile fields: model (man or woman), hair style, hair
// colour, skin tone, clothing slots (B857) and accessories, each picked from the ranges the models know.
export function wardrobe(seed){
  const model=seed%2,k=seed*13>>1
  // Men mostly in trousers; the top keeps the jacket colour about half the time.
  const top=model?k%11:[0,1,4,5,6,7,9,10][k%8],bottom=model?(k>>2)%5:[0,0,1,2][(k>>2)%4]
  return {model,hair:(seed*7+3)%8,hairColor:(seed*3+1)%10,skin:(seed*5)%4,gear:(seed*11)%7,
    fit:[top,k%2?0:(seed*7)%12,bottom,1+(seed*5)%11,(seed>>1)%5,(seed*3)%12],bag:(seed*5>>1)%4,jewel:model?1+(seed>>1)%3:(seed>>1)%3&2}
}

// How a walker moves: a pace between a stroll and a brisk walk, and a build
// that is a little wider or taller than the next person.
export function gait(seed){
  return {speed:1.2+(seed%5)*.15,width:1+((seed%3)-1)*.05,height:1+((seed%4)-1.5)*.04}
}
