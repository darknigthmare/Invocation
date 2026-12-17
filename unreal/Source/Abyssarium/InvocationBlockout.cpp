#include "InvocationBlockout.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Engine/StaticMesh.h"
#include "UObject/ConstructorHelpers.h"
AInvocationBlockout::AInvocationBlockout() {
 RootComponent=CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Mesh(TEXT("/Engine/BasicShapes/Cube.Cube"));
 if(Mesh.Succeeded()) Cube=Mesh.Object;
}
void AInvocationBlockout::Box(FName Name,FVector Center,FVector Size) {
 auto* Part=NewObject<UStaticMeshComponent>(this,MakeUniqueObjectName(this,UStaticMeshComponent::StaticClass(),Name));
 Part->CreationMethod=EComponentCreationMethod::UserConstructionScript;
 Part->SetupAttachment(RootComponent);
 Part->SetStaticMesh(Cube);
 Part->SetRelativeLocation(Center);
 Part->SetRelativeScale3D(Size/100.f);
 Part->SetCollisionProfileName(TEXT("BlockAll"));
 Part->RegisterComponent();
}
void AInvocationBlockout::Room(const FString& Name,FVector C) {
 auto Add=[&](const TCHAR* S,FVector P,FVector D){Box(FName(*(Name+S)),C+P,D);};
 Add(TEXT("_Floor"),FVector(0,0,-10),FVector(600,600,20));
 Add(TEXT("_Ceiling"),FVector(0,0,310),FVector(600,600,20));
 // Each wall has a centered 120 cm passage and overhead lintel.
 for(float Side : {-1.f,1.f}) {
  for(float Segment : {-1.f,1.f}) {
   Add(TEXT("_WallX"),FVector(Side*290,Segment*180,150),FVector(20,240,300));
   Add(TEXT("_WallY"),FVector(Segment*180,Side*290,150),FVector(240,20,300));
  }
  Add(TEXT("_LintelX"),FVector(Side*290,0,265),FVector(20,120,70));
  Add(TEXT("_LintelY"),FVector(0,Side*290,265),FVector(120,20,70));
 }
 auto* Light=NewObject<UPointLightComponent>(this);
 Light->CreationMethod=EComponentCreationMethod::UserConstructionScript;
 Light->SetupAttachment(RootComponent);
 Light->SetRelativeLocation(C+FVector(0,0,260));
 Light->SetIntensity(2500.f);
 Light->SetAttenuationRadius(650.f);
 Light->RegisterComponent();
}
void AInvocationBlockout::OnConstruction(const FTransform& Transform) {
 Super::OnConstruction(Transform);
 if(!Cube) return;
 Room(TEXT("Storage"),FVector(-300,-300,0));
 Room(TEXT("Workshop"),FVector(300,-300,0));
 Room(TEXT("Ritual"),FVector(-300,300,0));
 Room(TEXT("Containment"),FVector(300,300,0));
 // Close exterior passages, leaving internal passages open.
 for(float Side : {-1.f,1.f}) for(float Offset : {-300.f,300.f}) {
  Box(TEXT("OuterX"),FVector(Side*590,Offset,115),FVector(20,120,230));
  Box(TEXT("OuterY"),FVector(Offset,Side*590,115),FVector(120,20,230));
 }
}
