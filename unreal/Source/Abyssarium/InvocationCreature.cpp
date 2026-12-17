#include "InvocationCreature.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "UObject/ConstructorHelpers.h"
AInvocationCreature::AInvocationCreature() {
 Mesh=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Placeholder"));
 RootComponent=Mesh;
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 if(Sphere.Succeeded()) Mesh->SetStaticMesh(Sphere.Object);
 Mesh->SetCollisionProfileName(TEXT("BlockAllDynamic"));
}
bool AInvocationCreature::InitializeCreature(const FString& Id,int32 Seed) {
 if(Id==TEXT("INF-3")) { Rig=EInvocationRig::Biped; LimbCount=4; }
 else if(Id==TEXT("INF-4")) { Rig=EInvocationRig::Quadruped; LimbCount=4; }
 else if(Id==TEXT("SPE-1")) { Rig=EInvocationRig::Floating; LimbCount=0; }
 else return false;
 ArchetypeId=Id; GenomeSeed=Seed;
 FRandomStream Random(Seed);
 EyeCount=Rig==EInvocationRig::Floating?Random.RandRange(0,2):2*Random.RandRange(1,3);
 SizeFactor=Random.RandRange(3,6)*.25f;
 const FVector Shape=Rig==EInvocationRig::Biped?FVector(.55,.55,1.2):Rig==EInvocationRig::Quadruped?FVector(1.2,.65,.55):FVector(.7,.7,.7);
 Mesh->SetRelativeScale3D(Shape*SizeFactor);
 return true;
}

void AInvocationCreature::SimulateCycle(bool Powered,bool Suitable) {
 ++Age;
 Energy=FMath::Max(0,Energy-1);
 Stress=FMath::Clamp(Stress+((!Powered||!Suitable||Energy<25)?3:-1),0,100);
 Behavior=Energy<25?TEXT("seeking_energy"):Stress>=60?TEXT("agitated"):TEXT("resting");
 if(Powered&&Suitable&&Energy>=50&&Stress<40&&Age%10==0) Products=FMath::Min(5,Products+1);
}
void AInvocationCreature::ReceiveCare() {
 Energy=FMath::Min(100,Energy+10);
 Stress=FMath::Max(0,Stress-10);
 Trust=FMath::Min(100,Trust+2);
}
