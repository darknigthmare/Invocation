#include "InvocationAlchemyStation.h"
#include "InvocationInventory.h"
#include "InvocationCatalogSubsystem.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Engine/GameInstance.h"
#include "UObject/ConstructorHelpers.h"
AInvocationAlchemyStation::AInvocationAlchemyStation() {
 Mesh=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Station"));
 RootComponent=Mesh;
 Inventory=CreateDefaultSubobject<UInvocationInventory>(TEXT("Inventory"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
 if(Cube.Succeeded()) Mesh->SetStaticMesh(Cube.Object);
 Mesh->SetCollisionProfileName(TEXT("BlockAll"));
}
void AInvocationAlchemyStation::Interact_Implementation(AActor* InstigatorActor) { if(IsValid(InstigatorActor)) OpenStation(InstigatorActor); }
bool AInvocationAlchemyStation::Craft(const FString& RecipeId,int32 Batches) {
 auto* GI=GetWorld()?GetWorld()->GetGameInstance():nullptr;
 auto* Catalog=GI?GI->GetSubsystem<UInvocationCatalogSubsystem>():nullptr;
 FString RequiredStation;
 TMap<FString,int32> Inputs,Outputs;
 return Catalog && Catalog->GetRecipe(RecipeId,RequiredStation,Inputs,Outputs) && RequiredStation==StationType && Inventory->Transform(Inputs,Outputs,Batches);
}
